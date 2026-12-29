// Each company's browser file (browser/*.yaml, contract: src/contracts/browser.ts), checked as the Worker starts: a file that
// asks for more than the Role Contract stops it there. The rest of the code sees one duty's part of one company's file.
import { BrowserFile, checkBrowserFile, type Portal as PortalData, type READS } from "../contracts/browser.ts";
import { DutyRegistry } from "../contracts/duty.ts";
import { JOB } from "../role/job.ts";
import { DUTIES_DATA } from "../role/role.generated.ts";
import { FILES as DATA } from "./files.generated.ts";

export type Portal = PortalData & { reads: (typeof READS)[number][]; submits: string[] };
/** What one duty's browser may do at one company. */
export type DutyBrowser = { orgId: string; duty: string; allowedDomains: string[]; maxPages: number; portals: Portal[] };

export function loadBrowserFiles(data: unknown[]): Map<string, BrowserFile> {
  const files = data.map((x) => BrowserFile.parse(x)), registry = DutyRegistry.parse(DUTIES_DATA);
  const wrong = files.flatMap((f) => checkBrowserFile(f, JOB.contract, registry));
  if (new Set(files.map((f) => f.company)).size !== files.length) wrong.push("two files for one company");
  if (wrong.length) throw new Error(`a browser file asks for more than its worker has: ${wrong.join("; ")}`);
  return new Map(files.map((f) => [f.company, f]));
}
const FILES = loadBrowserFiles(DATA);

/** The portals a company has a sign-in for, for its list of vault references. */
export const portalsOf = (orgId: string): PortalData[] => FILES.get(orgId)?.portals ?? [];
/** One duty's part of the file. No file, or a duty that isn't in it, is a browser that reaches no host. */
export function dutyBrowser(f: BrowserFile | undefined, orgId: string, duty: string): DutyBrowser {
  const d = f && Object.hasOwn(f.duties, duty) ? f.duties[duty] : undefined;
  if (!f || !d) return { orgId, duty, allowedDomains: [], maxPages: 0, portals: [] };
  return { orgId, duty, allowedDomains: [...d.sites], maxPages: d.max_pages, portals: f.portals.filter((p) => d.portals.includes(p.id)).map((p) => ({ ...p, reads: d.reads, submits: d.submits })) };
}
export const browserFileOf = (orgId: string, duty: string): DutyBrowser => dutyBrowser(FILES.get(orgId), orgId, duty);

/** The same for a deployed worker. A stand-in portal is a test source: only a worker whose test sources are on may open it,
 *  and production never has the switch (cloudflare.config.ts). */
export function liveBrowser(env: { TEST_SOURCES?: unknown }, orgId: string, duty: string): DutyBrowser {
  const f = browserFileOf(orgId, duty);
  if (env.TEST_SOURCES === "on") return f;
  const off = f.portals.filter((p) => p.simulation).map((p) => p.host);
  return { ...f, allowedDomains: f.allowedDomains.filter((h) => !off.includes(h)), portals: f.portals.filter((p) => !p.simulation) };
}
