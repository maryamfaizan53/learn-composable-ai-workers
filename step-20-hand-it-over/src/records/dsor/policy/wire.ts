// Step 11: the policy with its real connections, for one company. The actions key opens one short connection per call and is
// given to nothing else. A company with no such key has no policy: the worker then prepares and never acts.
import { neonGate } from "../../../role/gate.ts";
import type { TenantDb } from "../../db/types.ts";
import type { DutyStore } from "../../../duties/store.ts";
import { INTRODUCTION } from "../../../identity/introduction.ts";
import type { Key } from "../../../identity/keys.ts";
import type { InboxRole } from "../../../inbox/views.ts";
import type { Records } from "../../ssor/business.ts";
import type { SourcesClient } from "../../../sources/client.ts";
import type { OwnRecords } from "./actions.ts";
import type { PolicyDeps } from "./authorize.ts";
import { signer } from "../../../inbox/evidence.ts";
import { ADVICE } from "../../../browser/advice.ts";
import { connectActions, type ActionsClient, type Receipt } from "./sandbox.ts";

/** Step 13: the company's browser, as the policy sees it: one action, and what the portal shows for it. */
export type PortalActions = {
  submitAdvice(a: { action_key: string; params: Record<string, unknown> }): Promise<{ receipt: Receipt } | { refused: string }>;
  adviceReceipt(actionKey: string): Promise<Receipt | undefined>;
};
/** Step 17: the other company's agent, as the policy sees it: one answer, and what is known of it. */
export type PartnerAnswers = {
  answer(a: { action_key: string; params: Record<string, unknown> }): Promise<{ receipt: Receipt } | { refused: string }>;
  receipt(actionKey: string): Promise<Receipt | undefined>;
};
const ANSWER = "answer-partner", OWN = ["categorise-bank-line", "change-rung", "sign-mandate", "turn-pay-switch"];
/** Each action goes to the place that does it; a key names its action, so its receipt is read from the same place. */
export const actionsBy = (sandbox: ActionsClient, portal: PortalActions | undefined, partner?: PartnerAnswers, ours?: OwnRecords): ActionsClient => ({
  perform: async (action, a) => (OWN.includes(action) ? (ours ? ours.perform(action, a) : { refused: "I keep no such records here" }) : action === ANSWER ? (partner ? partner.answer({ action_key: a.action_key, params: a.params }) : { refused: "the worker deals with no partner here" }) : action !== ADVICE ? sandbox.perform(action, a) : portal ? portal.submitAdvice({ action_key: a.action_key, params: a.params }) : { refused: "the worker has no browser at this company" }),
  receipt: async (k) => (OWN.some((x) => k.endsWith(`:${x}`)) ? ours?.receipt(k) : k.endsWith(`:${ANSWER}`) ? partner?.receipt(k) : !k.endsWith(`:${ADVICE}`) ? sandbox.receipt(k) : portal?.adviceReceipt(k)),
  close: () => sandbox.close(),
});

export function policyFor(o: { /** Step 12 of Part III. */ runs?: PolicyDeps["runs"]; db: TenantDb; records: Records; duties: DutyStore; sources: SourcesClient; url: string; key: Key; /** Signs the proof of an approval. */ approvals: Key; company: string; roleOf(companyId: string, userId: string): Promise<InboxRole | undefined>; now(): string; portal?: PortalActions; /** Step 17. */ partner?: PartnerAnswers; /** Step 18. */ ours?: OwnRecords }): PolicyDeps {
  const once = async <T>(f: (c: ActionsClient) => Promise<T>): Promise<T> => {
    const c = await connectActions({ url: o.url, token: o.key });
    try { return await f(c); } finally { await c.close().catch(() => {}); }
  };
  return {
    ...(o.runs ? { runs: o.runs } : {}),
    gate: neonGate({ db: o.db, duties: o.duties, now: o.now, roleOf: o.roleOf }),
    db: o.db, records: o.records, duties: o.duties, sources: o.sources, now: o.now, introduction: INTRODUCTION, company: o.company, roleOf: o.roleOf,
    signer: signer(o.approvals.reveal()),
    actions: actionsBy({ perform: (action, a) => once((c) => c.perform(action, a)), receipt: (k) => once((c) => c.receipt(k)), close: async () => {} }, o.portal, o.partner, o.ours),
    ...(o.ours ? { ours: o.ours } : {}),
  };
}

/** Step 19: Ledger Desk's own records have two keepers, one for what a person signs about money and one for the rest. */
const MONEY = ["sign-mandate", "turn-pay-switch"], MONEY_OPTIONS = ["mandate", "open_mandate", "pay_switch"];
export const ownAll = (autonomy: OwnRecords, money: OwnRecords): OwnRecords => ({
  prepare: (p, t, option, now) => (MONEY_OPTIONS.includes((t.latest.options as { id: string; kind?: string }[]).find((x) => x.id === option)?.kind ?? "") ? money : autonomy).prepare(p, t, option, now),
  perform: (action, a) => (MONEY.includes(action) ? money : autonomy).perform(action, a),
  receipt: (key) => autonomy.receipt(key), // both keep them in one table
});
