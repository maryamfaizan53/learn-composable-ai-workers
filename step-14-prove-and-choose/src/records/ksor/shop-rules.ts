// Step 39: the shop's own skill (founder's "10.a": its udhaar limit and the owner's rules), versioned.
// A new version is a DRAFT; only the shop's owner approves it (audited), and only the latest approved
// version is ever served. The limit is guidance the skill gives the AI app, not a control in the door:
// a limit the door enforces would be a KSoR control, approved by the expert (not built).
import { z } from "zod";
import type { SkillFile } from "../../contracts/skill.ts";
import type { TenantDb } from "../db/types.ts";
import { personEnvelope } from "../../contracts/tenant-envelope.ts";
import { act, command } from "../dsor/door.ts";
import { createMemoryDoorLog, createNeonDoorLog, type DoorLog } from "../dsor/log.ts";
import { BY_PERSON } from "../made-by.ts";
import { createStaticKsor } from "./ksor.ts";
import type { Query } from "../db/types.ts";
import type { TenantContext } from "../dsor/types.ts";
import { AMOUNT_PATTERN, fromPaisa, toPaisa } from "../../money.ts";
import { PERSONAL } from "../../feedback/feedback.ts";

export const ShopRulesInput = z.strictObject({
  udhaarLimit: z.string().regex(AMOUNT_PATTERN).refine((a) => Number(a) > 0, "above zero").nullable()
    .describe("Most udhaar one customer should owe, in rupees, e.g. \"5000\". null for no limit."),
  rules: z.array(z.string().trim().min(3).max(200)).max(10)
    .describe("The owner's own rules, one short line each, e.g. \"Naye customer ko 1000 se zyada udhaar nahi\"."),
});
export type ShopRulesInput = z.infer<typeof ShopRulesInput>;
export type ShopRules = ShopRulesInput & { version: number; state: "draft" | "approved"; approvedAt?: string };

export class NotPersonal extends Error {}
/** The rules travel to the AI app: no phone numbers, emails or ID numbers in them. Refused, not cleaned. */
export function checkRules(input: ShopRulesInput) {
  for (const r of input.rules) if (PERSONAL.some((re) => re.test(r))) throw new NotPersonal("a rule looks like it holds personal details (a phone, email or ID number); write it without them");
}

export const SKILL_NAME = "shop-rules";
export const SHOP_RULES_URI = `skill://ledger-desk/shop/${SKILL_NAME}/SKILL.md`;
const describe = (r: ShopRules) => `This shop's own udhaar rules, set and approved by the shop's owner (version ${r.version}). Use whenever you propose an udhaar entry or answer a question about who may get udhaar in this shop.`;
/** The owner's approved rules as a skill. The document it encodes is the owner's own, one version for one version. */
export const shopRulesSkill = (r: ShopRules): SkillFile => ({ name: SKILL_NAME, description: describe(r), metadata: { version: String(r.version), ksor_document: SKILL_NAME, ksor_version: String(r.version) }, uri: SHOP_RULES_URI, text: renderShopRules(r) });
/** The skill's SKILL.md, built from the approved settings. Plain text from the owner, set in a list. */
export function renderShopRules(r: ShopRules): string {
  const limit = r.udhaarLimit
    ? `- Udhaar limit: one customer should not owe more than **Rs ${r.udhaarLimit}**. Before proposing new udhaar, check the customer's balance with \`udhaar_balances\`; if the new entry takes them over the limit, say so to the owner and still let the owner decide. Never refuse or change the entry yourself.`
    : "- No udhaar limit is set for this shop.";
  const rules = r.rules.length ? r.rules.map((x) => `- ${x.replace(/\s+/g, " ")}`).join("\n") : "- None yet.";
  return `---
name: ${SKILL_NAME}
description: ${describe(r)}
metadata:
  version: "${r.version}"
  ksor_document: ${SKILL_NAME}
  ksor_version: "${r.version}"
---

# This shop's rules (version ${r.version})

These are the shop owner's own rules, approved by the owner in Ledger Desk. They guide what you tell the owner. They never let you post, confirm or change an entry: every entry is still proposed with \`propose_udhaar\` and posted only after the owner says yes.

${limit}

## The owner's rules

${rules}
`;
}

export type ShopRulesStore = {
  /** Saves the input as a new draft version; returns it. */
  draft(ctx: TenantContext, input: ShopRulesInput): Promise<ShopRules>;
  /** Approves that draft version. Returns undefined if there is no such draft. */
  approve(ctx: TenantContext, version: number): Promise<ShopRules | undefined>;
  latestApproved(companyId: string): Promise<ShopRules | undefined>;
  latestDraft(companyId: string): Promise<ShopRules | undefined>;
};

/** The owner's yes admits a version to the KSoR, so it is a command like any other (step 7). A draft admits nothing. */
async function admitted(log: DoorLog, now: () => string, ctx: TenantContext, version: number, waiting: () => Promise<ShopRules | undefined>, approve: () => Promise<ShopRules | undefined>): Promise<ShopRules | undefined> {
  const context = personEnvelope({ orgId: ctx.companyId, userId: ctx.userId }), id = `shop-rules:${ctx.companyId}`;
  const again = async () => ({ status: "already_done" as const, reason: "this version was approved before" });
  const r = await act<ShopRules>({ log, relied: createStaticKsor().relied, now, by: BY_PERSON }, context, command({ action: "approve_shop_rules", arguments: { version }, key: `${id}:v${version}`, context, subject: id, revision: version }), {
    revisionNow: async () => (await waiting())?.version ?? 0,
    first: async (go) => {
      await go();
      const done = await approve();
      return done ? { status: "done", reason: `version ${version} is admitted`, data: done } : { status: "nothing_happened", reason: "that draft is no longer waiting" };
    },
    again,
  });
  return r.data;
}

export function createMemoryShopRulesStore(now: () => Date = () => new Date()): ShopRulesStore & { log: DoorLog } {
  const log = createMemoryDoorLog();
  const byCompany = new Map<string, ShopRules[]>();
  const list = (c: string) => byCompany.get(c) ?? (byCompany.set(c, []), byCompany.get(c)!);
  return {
    log,
    async draft(ctx, input) { const l = list(ctx.companyId); const r: ShopRules = { ...input, udhaarLimit: input.udhaarLimit && fromPaisa(toPaisa(input.udhaarLimit)), rules: [...input.rules], version: l.length + 1, state: "draft" }; l.push(r); return { ...r }; },
    approve: (ctx, version) => admitted(log, () => now().toISOString(), ctx, version, async () => [...list(ctx.companyId)].reverse().find((x) => x.state === "draft"), async () => {
      const r = list(ctx.companyId).find((x) => x.version === version && x.state === "draft");
      if (!r) return undefined;
      r.state = "approved"; r.approvedAt = now().toISOString();
      return { ...r };
    }),
    async latestApproved(c) { const r = [...list(c)].reverse().find((x) => x.state === "approved"); return r && { ...r }; },
    async latestDraft(c) { const r = [...list(c)].reverse().find((x) => x.state === "draft"); return r && { ...r }; },
  };
}

const rowOf = (r: any): ShopRules => ({
  version: Number(r.version), udhaarLimit: r.udhaar_limit ?? null, rules: r.rules ?? [],
  state: r.state, ...(r.approved_at ? { approvedAt: new Date(r.approved_at).toISOString() } : {}),
});

const COLS = "version, udhaar_limit::text, rules, state, approved_at";
const latestTx = async (q: Query, state: "draft" | "approved") => { const r = (await q(`SELECT ${COLS} FROM company_skills WHERE state = $1 ORDER BY version DESC LIMIT 1`, [state])).rows[0]; return r ? rowOf(r) : undefined; };
export const latestApprovedTx = (q: Query) => latestTx(q, "approved");

export function createNeonShopRulesStore(db: TenantDb): ShopRulesStore {
  const latestDraft = (c: string) => db.withTenant(c, (q) => latestTx(q, "draft"));
  return {
    draft: (ctx, input) => db.withTenant(ctx.companyId, async (q) => rowOf((await q(
      `INSERT INTO company_skills (company_id, version, udhaar_limit, rules, created_by)
       VALUES (current_setting('app.company_id', true), (SELECT coalesce(max(version), 0) + 1 FROM company_skills), $1::numeric, $2::jsonb, $3)
       RETURNING ${COLS}`, [input.udhaarLimit, JSON.stringify(input.rules), ctx.userId])).rows[0])),
    approve: (ctx, version) => admitted(createNeonDoorLog(db), () => new Date().toISOString(), ctx, version, () => latestDraft(ctx.companyId), () => db.withTenant(ctx.companyId, async (q) => {
      const r = (await q(`UPDATE company_skills SET state = 'approved', approved_by = $2, approved_at = clock_timestamp()
                          WHERE version = $1 AND state = 'draft' RETURNING ${COLS}`, [version, ctx.userId])).rows[0];
      return r ? rowOf(r) : undefined;
    })),
    latestApproved: (c) => db.withTenant(c, latestApprovedTx),
    latestDraft,
  };
}
