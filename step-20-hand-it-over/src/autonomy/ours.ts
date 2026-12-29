// What a signed yes does in Ledger Desk's own records (step 18): it files a list of bank lines, or raises one rung. The policy calls
// this like any other place that acts: prepare says what the option means now, perform does it once, and the receipt is kept in the
// same transaction. Who said yes is read from the approval, never handed in.
import { RUNG_WORDS, RungProposal } from "../contracts/autonomy.ts";
import { FileLines, type Category } from "../contracts/bank-lines.ts";
import { grantorsOf } from "../contracts/roster.ts";
import type { Query } from "../records/db/types.ts";
import { canonical, revisionHash, sha256, type OwnRecords, type Preparation, type SourceVersions } from "../records/dsor/policy/actions.ts";
import type { Receipt } from "../records/dsor/policy/sandbox.ts";
import { TEAMS } from "./company-file.ts";
import { CATEGORISE_DUTY, CHANGE, FILE, REVIEW_DUTY, type AutonomyDeps } from "./deps.ts";
import { assembleTx } from "./evidence.ts";
import { grantTx, keepReceiptTx, receiptTx } from "./ledger.ts";
import { asFiled, earlierTx, linesOf, linesTx, settleTx } from "./lines/book.ts";
import { verify } from "./lines/verifier.ts";
import { feedOf } from "./run.ts";

class No extends Error {}
export function ownRecords(d: AutonomyDeps, org: string): OwnRecords {
  const said = async (q: Query, key: string) => (await q(`SELECT a.id, a.approved_by FROM authorised_actions x JOIN approvals a ON a.org_id = x.org_id AND a.id = x.approval_id WHERE x.action_key = $1 AND x.status NOT IN ('refused', 'cancelled')`, [key])).rows[0] as { id: string; approved_by: string } | undefined;
  const receipt = (r: Awaited<ReturnType<typeof receiptTx>>): Receipt | undefined => r && { receipt_id: `own-${r.action_key}`, tenant: org, action_key: r.action_key, action: r.action, params: r.params, done_at: new Date(r.at).toISOString() };
  return {
    async prepare(p, t, optionId, now): Promise<Preparation> {
      const no = (reason: string): Preparation => ({ ok: false, reason }), o = (t.latest.options as { id: string; kind: string; lines?: unknown; proposal?: unknown }[]).find((x) => x.id === optionId)!;
      const made = async (action: string, params: Record<string, unknown>, sources: SourceVersions, say: string): Promise<Preparation> => ({ ok: true, option: o, actions: [{ action, params, sources, say, amountPkr: 0, hash: await revisionHash({ tenant: org, duty: t.duty, task: t.id, revision: t.currentRevision, option: o.id, action, params, sources }) }] });
      if (o.kind === "file_lines" && t.duty === CATEGORISE_DUTY) {
        const asked = FileLines.shape.lines.parse(o.lines), rows = (await linesOf(d.db, org, "line_id = ANY($1) AND state = 'waits' AND settled_by IS NULL", [asked.map((l) => l.line)])).filter((l) => l.sure && l.proposed);
        if (!rows.length) return no("every line of this list has been answered since");
        const feed = await feedOf(await d.sources(org), now), before = await d.db.withTenant(org, earlierTx);
        for (const l of rows) { const v = verify({ line: l.id, category: l.proposed, amountPkr: l.amountPkr, direction: l.direction }, { feed, before, filed: false }); if (v.verdict === "block") return no(`"${l.summary}" no longer passes my own check: ${v.why}`); }
        const lines = rows.map(asFiled), sources = await Promise.all(rows.map(async (l): Promise<[string, string]> => [l.id, (await sha256(canonical({ ...asFiled(l), summary: l.summary, at: l.at }))).slice(0, 16)]));
        return made(FILE, FileLines.parse({ lines }) as unknown as Record<string, unknown>, sources, `File ${lines.length} bank ${lines.length === 1 ? "line" : "lines"}: ${rows.map((l) => `"${l.summary}" as ${l.proposed}`).join("; ")}`);
      }
      if (o.kind === "rung" && t.duty === REVIEW_DUTY) {
        const was = RungProposal.parse(o.proposal), a = await d.db.withTenant(org, (q) => assembleTx(d, q, org, was, now));
        if (!a.ok) return no(`I can't ask for this any more: ${a.why.join("; ")}`);
        if (a.proposal.from !== was.from || a.proposal.to !== was.to) return no("I stand on another rung now, so this question is out of date");
        const x = a.proposal, params = RungProposal.parse(x) as unknown as Record<string, unknown>;
        return made(CHANGE, params, [[`ledger:${x.duty}:${x.type}`, (await sha256(canonical(params))).slice(0, 16)]], `Raise ${x.type} from "${RUNG_WORDS[x.from]}" to "${RUNG_WORDS[x.to]}": ${x.evidence.accepted} of ${x.evidence.cases} right, ${x.evidence.quiet_days} quiet days`);
      }
      return no("this duty has no such option");
    },
    async perform(action, a) {
      try {
        return await d.db.withTenant(org, async (q) => {
          const by = await said(q, a.action_key), at = a.as_of;
          if (!by) throw new No("no approval stands behind this");
          if (action === FILE) for (const l of FileLines.parse(a.params).lines) {
            const was = (await linesTx(q, "line_id = $1 AND settled_by IS NULL AND state = 'waits'", [l.line]))[0];
            if (!was || was.proposed !== l.category) throw new No("a line of this list was answered a moment ago");
            await settleTx(q, l.line, l.category as Category, by.approved_by, at);
          } else if (action === CHANGE) {
            const p = RungProposal.parse(a.params), now = await assembleTx(d, q, org, p, at);
            if (!grantorsOf(TEAMS.get(org), p.worker, p.type).includes(by.approved_by)) throw new No("the roster doesn't name this person as somebody who may grant it");
            if (!now.ok || canonical(now.proposal) !== canonical(p)) throw new No("the evidence isn't what it was when this was shown");
            if (!(await grantTx(d, q, org, p, { person: by.approved_by, approval: by.id, at }))) throw new No("the rung moved a moment ago");
          } else throw new No("I keep no such records here");
          if (!(await keepReceiptTx(q, { action_key: a.action_key, action, params: a.params, at }))) throw new No("it was done already");
          return { receipt: receipt(await receiptTx(q, a.action_key))! };
        });
      } catch (e) { if (e instanceof No) return { refused: e.message }; throw e; }
    },
    receipt: (key) => d.db.withTenant(org, async (q) => receipt(await receiptTx(q, key))),
  };
}
