// Once a day (step 19): what the provider says moved, against what our records say. It changes nothing. A day where both agree is quiet.
import type { ProviderMove } from "../contracts/commerce.ts";
import { START } from "../contracts/authorize.ts";
import type { TenantDb } from "../records/db/types.ts";
import { canonical, sha256 } from "../records/dsor/policy/hash.ts";
import { quiet, review, type RoleResult } from "../results/make.ts";
import { dutyRun } from "../role/gate.ts";
import { whyHalted } from "../stop/switch.ts";
import { activeStops, whyStopped } from "../stops/stops.ts";
import { RECONCILE_DUTY, rs, tell, type CommerceDeps } from "./deps.ts";
import type { PayProvider } from "./provider.ts";
import { checkoutKey, checkoutsTx, keyOf, paymentsTx } from "./store.ts";

export const DAYS_BACK = 3, SETTLES_MS = 60 * 60_000;
export type Difference = { key: string; says: string };
type Ours = { key: string; direction: "out" | "in"; amount: number; reference: string; state: "open" | "moved" | "not"; at: string };
export function differences(ours: readonly Ours[], theirs: readonly ProviderMove[], now: string): Difference[] {
  const out: Difference[] = [], add = (key: string, says: string) => out.push({ key, says }), old = (at: string) => Date.parse(now) - Date.parse(at) > SETTLES_MS;
  for (const m of theirs) {
    const o = ours.find((x) => x.key === m.key);
    if (!o || o.direction !== m.direction) add(m.key, `the provider has ${rs(m.amount_pkr)} ${m.direction === "out" ? "going out" : "coming in"} for ${m.reference || "no reference"} (${m.id}), and I know nothing of it`);
    else if (o.amount !== m.amount_pkr) add(m.key, `${o.reference}: the provider says ${rs(m.amount_pkr)}, and I say ${rs(o.amount)}`);
    else if (m.state === "refunded") add(m.key, `${o.reference}: the provider says that ${rs(m.amount_pkr)} was refunded`);
    else if (m.state === "paid" && o.state !== "moved" && old(m.at)) add(m.key, `${o.reference}: the provider says that it is paid, and its signed event never reached me`);
    else if (m.state === "failed" && o.state === "moved") add(m.key, `${o.reference}: I have it as paid, and the provider says that it failed`);
  }
  for (const o of ours) if (o.state === "moved" || (o.state === "open" && old(o.at))) if (!theirs.some((m) => m.key === o.key)) add(o.key, `${o.reference}: I sent ${rs(o.amount)}, and the provider has no such payment`);
  return out;
}
/** Both lists for the last days, side by side. It only reads. */
export async function compare(db: TenantDb, org: string, provider: Pick<PayProvider, "list">, now: string): Promise<{ checked: number; differences: Difference[]; ever: boolean }> {
  const from = new Date(Date.parse(now) - DAYS_BACK * 86_400_000).toISOString(), recent = (at: string | null) => !!at && Date.parse(at) >= Date.parse(from);
  const { p, c } = await db.withTenant(org, async (q) => ({ p: await paymentsTx(q), c: await checkoutsTx(q, "true", []) }));
  if (!p.length && !c.length && !(await db.withTenant(org, (q) => q(`SELECT 1 FROM pay_switch_moves LIMIT 1`))).rows.length) return { checked: 0, differences: [], ever: false };
  const theirs = await provider.list(from, now);
  const ours: Ours[] = [
    ...p.filter((x) => recent(x.paidAt)).map((x): Ours => ({ key: keyOf(org, x), direction: "out", amount: x.amountPkr, reference: x.invoice, state: x.state === "moved" ? "moved" : ["paying", "unknown", "sent"].includes(x.state) ? "open" : "not", at: x.paidAt! })),
    ...c.filter((x) => x.amountPkr !== null && recent(x.at)).map((x): Ours => ({ key: checkoutKey(org, x.id), direction: "in", amount: x.amountPkr!, reference: x.invoice, state: x.state === "completed" ? "moved" : x.state === "charging" ? "open" : "not", at: x.at })),
  ];
  return { checked: theirs.length, differences: differences(ours, theirs, now), ever: true };
}
export async function reconcile(d: CommerceDeps, org: string, requestId: string = crypto.randomUUID()): Promise<{ checked: number; differences: Difference[]; result: RoleResult }> {
  const run = dutyRun(d.gate, { orgId: org, dutyId: RECONCILE_DUTY, requestId }), none = (result: RoleResult) => ({ checked: 0, differences: [], result }), now = d.now();
  const stop = (await whyHalted(d.db, org)) ?? whyStopped(await activeStops(d.db, org, now), RECONCILE_DUTY, RECONCILE_DUTY), may = stop ? undefined : await run.check({ name: START }, { fresh: true });
  if (stop || may!.decision !== "allow") return none({ version: 1, status: "refused", code: "not-allowed", reason: stop ?? (may as { reason: string }).reason });
  if (!d.book.has(org)) return none(quiet("this company has no commerce contract"));
  const { checked, differences: found, ever } = await compare(d.db, org, d.provider(org), now);
  if (!ever) return none(quiet("no money has ever moved here"));
  // The same difference is one message, however many days it stands.
  for (const x of found) await tell(d, org, RECONCILE_DUTY, `differs:${(await sha256(canonical(x))).slice(0, 24)}`, `The payment provider's list and mine differ. ${x.says}. I changed nothing; please look at it with the provider.`);
  d.trace?.note({ "bricks.outcome": found.length ? "differs" : "quiet", "bricks.acted": found.length > 0 });
  return { checked, differences: found, result: found.length ? review("unsure", found.map((x) => x.says).join("; ")) : quiet(`${checked} movements, and no difference`) };
}
