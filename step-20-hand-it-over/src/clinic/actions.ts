// The clinic worker's book of actions (step 15). It has one: lock a month's claim in the clinic's billing system, so that a person
// can send it to the panel. The one check, the approval and the door around it are the shared ones; this file only says what the
// action is, from the records as they are now. A corrected session gives other parameters, so an older approval fits nothing.
import { z } from "zod";
import { canonical, revisionHash, sha256, type ActionBook, type Preparation, type Prepared, type SourceVersions } from "../records/dsor/policy/actions.ts";
import { claimable, clinicBooks, latest, monthName, rs, sum, type Row } from "./books.ts";
import { Month } from "../contracts/clinic-result.ts";

export const FINALISE = "finalise-claim";
export const ClaimParams = z.strictObject({ claim: z.string().min(1), panel: z.string().min(1), month: Month, lines: z.array(z.strictObject({ session: z.string(), amount_pkr: z.number().int().nonnegative() })).min(1), total_pkr: z.number().int().positive() });
export type ClaimOption = { id: string; kind: "finalise_claim"; label: string; panel: string; month: string; sessions: number; total_pkr: number; /** The last day it can be done: the worker wakes when it has passed. */ date: string };

export const CLINIC_BOOK: ActionBook = {
  params: { [FINALISE]: ClaimParams },
  async prepare(d, p, t, _drafts, optionId): Promise<Preparation> {
    const no = (reason: string): Preparation => ({ ok: false, reason });
    const o = (t.latest.options as ClaimOption[]).find((x) => x.id === optionId && x.kind === "finalise_claim");
    if (!o) return no("that isn't one of this revision's options");
    const now = d.now(), rows = (await Promise.all((["calendar_list", "documents_read"] as const).map((x) => d.sources.call(x, { as_of: now })))).flat() as Row[];
    const b = clinicBooks(rows, now), panel = b.panels.find((x) => x.id === o.panel);
    if (!panel) return no("the clinic has no such panel any more");
    if (b.claims.some((c) => c.panel === o.panel && c.month === o.month)) return no(`the ${monthName(o.month)} claim for ${panel.name} is already locked`);
    const lines = claimable(b, o.panel, o.month).map((s) => ({ session: s.id, amount_pkr: s.fee })), total = sum(lines.map((l) => l.amount_pkr));
    if (lines.length !== o.sessions || total !== o.total_pkr) return no("the sessions changed since this was prepared, so the claim has to be prepared again");
    const used = new Set(lines.map((l) => l.session)), sources: SourceVersions = [];
    for (const r of latest(rows, now)) {
      if (!used.has(r.source_id) && !(r.kind === "panel" && r.panel === o.panel)) continue;
      // The patient and the notes aren't behind a claim: a corrected note must not cost her a second approval.
      const { at: _at, patient: _p, notes: _n, summary: _s, ...rest } = r;
      sources.push([r.source_id, (await sha256(canonical(rest))).slice(0, 16)]);
    }
    sources.sort(([a], [c]) => (a < c ? -1 : 1));
    const params = ClaimParams.parse({ claim: t.id, panel: o.panel, month: o.month, lines, total_pkr: total });
    const hash = await revisionHash({ tenant: p.orgId, duty: t.duty, task: t.id, revision: t.currentRevision, option: o.id, action: FINALISE, params, sources });
    const act: Prepared = { action: FINALISE, params, amountPkr: total, hash, sources, say: `Lock the ${monthName(o.month)} claim for ${panel.name}: ${lines.length} sessions, ${rs(total)}. A person sends it; I don't.` };
    return { ok: true, option: o, actions: [act] };
  },
};
