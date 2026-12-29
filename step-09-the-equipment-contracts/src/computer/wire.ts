// Step 14: the computer's engine with its real connections, for one company.
import { browserFileOf } from "../browser/company-file.ts";
import { DUTY as STATEMENT_DUTY } from "../browser/engine.ts";
import { browserStore, type StatementDetail } from "../browser/store.ts";
import { companyView } from "../browser/wire.ts";
import { dutyRun, gatedSources, neonGate } from "../role/gate.ts";
import { PROCESS } from "../records/dsor/policy/computer.ts";
import type { TenantDb } from "../records/db/types.ts";
import { createNeonDutyStore } from "../duties/store.ts";
import { vault } from "../identity/keys.ts";
import { principalOf } from "../identity/principals.ts";
import { createNeonMeter } from "../identity/spending.ts";
import { addDays } from "../money/index.ts";
import { companyOf, guardSources, revokedFor } from "../quarantine/guard.ts";
import { createNeonRecords } from "../records/ssor/business.ts";
import { connectCloseFiles, connectSources, type CloseFiles, type SourcesClient } from "../sources/client.ts";
import { computerFileOf } from "./company-file.ts";
import { computerEngine, DUTY, type ComputerEngine } from "./engine.ts";
import { companyFolder, type Bucket } from "./folder.ts";
import { gather, type StatementSource } from "./inputs.ts";
import { computerMachine, type MachineStorage } from "./machine.ts";
import type { Box } from "./machine-options.ts";
import { computerStore } from "./store.ts";

export type ComputerEnv = { SOURCES_URL?: string; BETTER_AUTH_URL?: string; WORKING_FOLDERS?: Bucket; [k: string]: unknown };

/** The supplier's statement as step 13 last fetched it, up to ten days after the month: its checked figures and its files. */
export async function lastStatement(db: TenantDb, orgId: string, month: string, now: () => string): Promise<StatementSource | undefined> {
  const portal = computerFileOf(orgId, DUTY).supplierPortal;
  if (!portal || !browserFileOf(orgId, STATEMENT_DUTY).portals.some((p) => p.id === portal)) return undefined;
  const s = browserStore(db, orgId, now);
  const until = addDays(`${month}-28`, 13); // the statement that closes the month is fetched early in the next one
  const run = (await s.all()).filter((r) => r.kind === "statement" && r.duty === STATEMENT_DUTY && r.portal === portal && r.status === "done" && r.startedAt.slice(0, 10) <= until && r.startedAt.slice(0, 7) >= month).at(-1);
  const detail = run && ((await s.steps(run.id)).find((x) => x.step === "statement")?.detail as (StatementDetail & { document: string }) | undefined);
  return run && detail ? { document: detail.document, detail, files: await s.documents(run.id) } : undefined;
}

export type Sources = { items: SourcesClient; close: CloseFiles };
/** Reads every input of one month's close for one company, through the same guard as every other duty. */
export async function closeInputs(d: { db: TenantDb; orgId: string; now(): string; sources: Sources }, month: string) {
  const p = (await principalOf(d.db, d.orgId))!;
  const revoked = revokedFor(d.db, d.orgId, DUTY, d.now);
  const run = dutyRun(neonGate({ db: d.db, duties: createNeonDutyStore(d.db), now: d.now }), { orgId: d.orgId, dutyId: DUTY, processId: PROCESS });
  await run.must({ name: "close_files" });
  const { books, known } = await companyView(gatedSources(guardSources(d.sources.items, companyOf(p), revoked), run), companyOf(p), d.now());
  // Disconnected bank or documents: those files aren't read either.
  const gone = await revoked();
  const files = (await d.sources.close.files(month, d.now())).filter((f) => !gone.includes(f.kind === "bank" ? "bank" : "documents"));
  return gather({ files, books, known, statement: gone.includes("documents") ? undefined : await lastStatement(d.db, d.orgId, month, d.now), previous: await computerStore(d.db, d.orgId, d.now).previous(month) });
}

export async function engineFor(env: ComputerEnv, db: TenantDb, orgId: string, box: Box, storage: MachineStorage): Promise<{ engine: ComputerEngine; idleAt(): Promise<number | undefined>; close(): Promise<void> }> {
  const p = await principalOf(db, orgId);
  if (!p) throw new Error("no worker principal at this company");
  if (!env.WORKING_FOLDERS) throw new Error("no bucket for the working folder");
  const file = computerFileOf(orgId, DUTY);
  const now = () => new Date().toISOString();
  const machine = computerMachine({ box, storage, file, meter: createNeonMeter(db), now: Date.now });
  let open: Promise<Sources> | undefined;
  const connect = () => {
    if (!env.SOURCES_URL) throw new Error("no sources for this company");
    const at = { url: env.SOURCES_URL, token: vault(env).key(p, "sources") };
    return (open ??= Promise.all([connectSources(at), connectCloseFiles(at)]).then(([items, close]) => ({ items, close })));
  };
  return {
    engine: computerEngine({
      orgId, file, db, records: createNeonRecords(db), duties: createNeonDutyStore(db), machine, folder: companyFolder(env.WORKING_FOLDERS, orgId, now), now, reviewer: "your accountant",
      inputs: async (month) => closeInputs({ db, orgId, now, sources: await connect() }, month),
      link: (id) => `${env.BETTER_AUTH_URL ?? ""}/close/${id}`,
    }),
    idleAt: () => machine.idleAt(),
    close: async () => { await open?.then((s) => Promise.all([s.items.close(), s.close.close()])).catch(() => {}); },
  };
}
