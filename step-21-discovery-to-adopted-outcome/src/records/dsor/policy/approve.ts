// Step 11: how a person approves. The only ways in are the inbox's screens, as the signed-in person: nothing that reads an
// email, a document or a model's answer can reach this file (scripts/check-architecture.sh), so "Approved" in a message
// approves nothing. She approves the hashes of what she was shown; code prepares it again and compares before storing.
import type { Viewer } from "../../../inbox/inbox.ts";
import { principalOf } from "../../../identity/principals.ts";
import type { EvidenceClaims } from "../../../contracts/approval-evidence.ts";
import { enough, proofFor, type Proof } from "../../../contracts/contact.ts";
import { contactsOf } from "../../../inbox/contacts.ts";
import { keepEvidence } from "../../../inbox/evidence.ts";
import { MAIN_WORKER, whyHalted } from "../../../stop/switch.ts";
import { BILLS_BOOK, isAction, type Preparation } from "./actions.ts";
import { authorize, resolve, type ActionRow, type Outcome, type PolicyDeps } from "./authorize.ts";
import { actionsOf, approvalsOf } from "./carry-on.ts";
import { firstAction, mayApprove, ROLE_MATRIX } from "./matrix.ts";
import { STANDING_RULE } from "./standing.ts";

/** An approval lasts an hour: long enough to finish what she just approved, too short to be found and used next week. */
export const APPROVAL_MS = 60 * 60_000;

/** What approving this option would do, exactly as it would be done. */
export async function show(d: PolicyDeps, who: Viewer, taskId: string, revision: number, option: string): Promise<Preparation> {
  const t = await d.records.task(who.companyId, taskId);
  if (!t || t.status !== "open") return { ok: false, reason: "that task isn't open" };
  if (t.currentRevision !== revision) return { ok: false, reason: `the options changed (now revision ${t.currentRevision}); open the item again` };
  const p = await principalOf(d.db, who.companyId);
  if (!p) return { ok: false, reason: "the worker has no identity at this company yet" };
  return (d.book ?? BILLS_BOOK).prepare(d, p, t, await d.records.drafts(who.companyId, taskId), option);
}

export type Step = { action: string; say: string; outcome: Outcome };
export type Approved = { ok: true; steps: Step[] } | { ok: false; reason: string };

/**
 * Her yes to exactly what was on the screen. Each action gets its own approval, all stored together; then they are done
 * in order, and the first one that isn't done stops the rest.
 */
async function acted(d: PolicyDeps, who: Viewer, a: { taskId: string; revision: number; option: string; hashes: string[]; /** Step 8 of Part III: how she proved who she is. Only the approval page can say "passkey", after it checked one. */ proof?: Proof }): Promise<Approved> {
  // The role now, from the database, never the one a screen was drawn with.
  const role = await d.roleOf(who.companyId, who.userId);
  const t = await d.records.task(who.companyId, a.taskId);
  if (!t) return { ok: false, reason: "that task isn't open" };
  // Step 20: a yes to a stopped worker would be signed and then never used, so none is taken.
  if (await whyHalted(d.db, who.companyId)) return { ok: false, reason: "the worker is stopped here, so nothing was approved. Start it first, then look again" };
  const first = mayApprove(d.matrix ?? ROLE_MATRIX, t.duty, firstAction(d.matrix ?? ROLE_MATRIX, t.duty), role);
  if (!first.ok) return { ok: false, reason: first.reason };
  const before: { row: ActionRow; step: Step }[] = [];
  for (const row of await actionsOf(d, who.companyId, a.taskId, a.revision)) before.push({ row, step: { action: row.action, say: "", outcome: await resolve(d, who.companyId, row) } });
  const live = before.filter((x) => x.step.outcome.ok || !["denied", "refused"].includes(x.step.outcome.status)).map((x) => x.row);
  // One of them isn't settled, or its receipt is wrong: nothing more is done on top of it.
  if (before.some((x) => !x.step.outcome.ok && live.includes(x.row))) return { ok: true, steps: before.map((x) => x.step) };
  // A second click on what was already approved: the same receipts, no second action.
  if (live.length && live.length === before.length && a.hashes.length && a.hashes.every((h) => live.some((x) => x.hash === h))) return { ok: true, steps: before.map((x) => x.step) };
  const now = await show(d, who, a.taskId, a.revision, a.option);
  if (!now.ok) return { ok: false, reason: now.reason };
  const wanted = now.actions.filter((x) => !live.some((l) => l.action === x.action));
  if (!a.hashes.length || a.hashes.some((h) => !now.actions.some((x) => x.hash === h)) || wanted.some((x) => !a.hashes.includes(x.hash))) return { ok: false, reason: "something changed since this was shown, so nothing was approved; look again" };
  if (!wanted.length) return { ok: false, reason: "this was already done for this revision, so I won't do it again" };
  for (const x of wanted) {
    const may = mayApprove(d.matrix ?? ROLE_MATRIX, t.duty, x.action, role);
    if (!may.ok) return { ok: false, reason: may.reason };
  }
  const contacts = await contactsOf(d.db, who.companyId), given = a.proof ?? "signed-in";
  for (const x of wanted) {
    const needs = proofFor(contacts, who.userId, x.amountPkr);
    if (!needs.ok) return { ok: false, reason: needs.reason };
    if (!enough(given, needs.proof)) return { ok: false, reason: `Rs ${x.amountPkr.toLocaleString("en-US")} needs your passkey; approve it on the approval page` };
  }
  const at = d.now();
  await d.db.withTenant(who.companyId, async (q) => {
    for (const x of wanted) {
      await q(`UPDATE approvals SET closed_at = $2 WHERE hash = $1 AND used_at IS NULL AND closed_at IS NULL AND (expires_at <= $2
        OR EXISTS (SELECT 1 FROM stop_records s WHERE s.scope = 'approver' AND s.target = approvals.approved_by AND s.at >= approvals.approved_at)
        OR EXISTS (SELECT 1 FROM stop_moves m WHERE m.worker = $3 AND m.to_state = 'stopped' AND m.at >= approvals.approved_at))`, [x.hash, at, MAIN_WORKER]); // step 12: or its approver lost the right since; step 20: or the worker was stopped since
      const id = `apr-${crypto.randomUUID()}`, until = new Date(Date.parse(at) + APPROVAL_MS).toISOString();
      const made = await q(
        `INSERT INTO approvals (org_id, id, duty, task_id, revision, option_id, action, params, sources, hash, approved_by, approved_at, expires_at)
         VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) ON CONFLICT DO NOTHING RETURNING id`,
        [id, t.duty, t.id, a.revision, a.option, x.action, JSON.stringify(x.params), JSON.stringify(x.sources), x.hash, who.userId, at, until],
      );
      if (!made.rows.length) continue; // it stands already, with its own proof
      const claims: EvidenceClaims = { version: 1, orgId: who.companyId, approvalId: id, person: who.userId, proof: given, taskId: t.id, revision: a.revision, option: a.option, action: x.action, actionHash: x.hash, at: new Date(at).toISOString(), expiresAt: until, nonce: crypto.randomUUID() };
      await keepEvidence(q, { claims, signature: await d.signer.sign(claims) });
    }
  });
  const steps: Step[] = [];
  for (const x of wanted) {
    const outcome = await authorize(d, { tenant: who.companyId, person: { userId: who.userId }, duty: t.duty, task: t.id, action: x.action, parameters: x.params, revision: a.revision, option: a.option });
    steps.push({ action: x.action, say: x.say, outcome });
    if (!outcome.ok) break;
  }
  return { ok: true, steps };
}

/** A standing permission, only for an action the founder's rule allows and never wider than its limits. */
export async function grant(d: PolicyDeps, who: Viewer, g: { duty: string; action: string; max_amount_pkr: number; max_per_day: number; days: number }): Promise<{ ok: true; id: string } | { ok: false; reason: string }> {
  const may = mayApprove(d.matrix ?? ROLE_MATRIX, g.duty, g.action, await d.roleOf(who.companyId, who.userId));
  if (!may.ok) return may;
  const rule = d.standing ?? STANDING_RULE;
  const limit = rule.status === "decided" && isAction(g.action) ? rule.allowed[g.action] : undefined;
  if (!limit) return { ok: false, reason: `"${g.action}" always needs a fresh approval` };
  const whole = [g.max_amount_pkr, g.max_per_day, g.days].every((n) => Number.isInteger(n) && n > 0);
  if (!whole || g.max_amount_pkr > limit.max_amount_pkr || g.max_per_day > limit.max_per_day || g.days > limit.max_days) return { ok: false, reason: `a standing permission can be at most Rs ${limit.max_amount_pkr}, ${limit.max_per_day} a day, for ${limit.max_days} days` };
  const id = `grant-${crypto.randomUUID()}`;
  await d.db.withTenant(who.companyId, (q) => q(
    `INSERT INTO standing_grants (org_id, id, duty, action, max_amount_pkr, max_per_day, granted_by, granted_at, expires_at) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6, $7, $8)`,
    [id, g.duty, g.action, g.max_amount_pkr, g.max_per_day, who.userId, d.now(), new Date(Date.parse(d.now()) + g.days * 86_400_000).toISOString()]));
  return { ok: true, id };
}

/** Any owner ends any grant, at once. */
export async function revoke(d: PolicyDeps, who: Viewer, id: string): Promise<boolean> {
  if ((await d.roleOf(who.companyId, who.userId)) !== "owner") return false;
  return d.db.withTenant(who.companyId, async (q) => (await q(`UPDATE standing_grants SET revoked_at = $2 WHERE id = $1 AND revoked_at IS NULL RETURNING id`, [id, d.now()])).rows.length === 1);
}

/** She says no: an approval she gave for this task and the worker hasn't used is taken back. Returns how many. */
export async function takeBack(d: PolicyDeps, who: Viewer, taskId: string): Promise<number> {
  const t = await d.records.task(who.companyId, taskId);
  if (!t || !mayApprove(d.matrix ?? ROLE_MATRIX, t.duty, firstAction(d.matrix ?? ROLE_MATRIX, t.duty), await d.roleOf(who.companyId, who.userId)).ok) return 0;
  return d.db.withTenant(who.companyId, async (q) => (await q(`UPDATE approvals SET closed_at = $2 WHERE task_id = $1 AND used_at IS NULL AND closed_at IS NULL RETURNING id`, [taskId, d.now()])).rows.length);
}

/** For the product record: how much approving cost her, and any action without an exact approval or grant (must be zero). */
export async function approvalEffort(d: Pick<PolicyDeps, "db" | "records">, tenant: string): Promise<{ approvals: number; actions: number; withoutExactApproval: number; reviewMs: number[] }> {
  const [ap, ac, rv] = [await approvalsOf(d, tenant), await actionsOf(d, tenant), await d.records.reviews(tenant)];
  const exact = (a: ActionRow) => !!a.grantId || ap.some((p) => p.id === a.approvalId && p.hash === a.hash && p.action === a.action);
  return { approvals: ap.length, actions: ac.length, withoutExactApproval: ac.filter((a) => !exact(a)).length, reviewMs: rv.map((r) => r.reviewMs).filter((x): x is number => x !== null) };
}

/** The same, as the wake of the run that slept on this revision. A no leaves it asleep. */
export const approve: typeof acted = (d, who, a) => (d.runs ? d.runs.approved({ orgId: who.companyId, taskId: a.taskId, revision: a.revision, at: d.now() }, () => acted(d, who, a), (x) => x.ok) : acted(d, who, a));
