// The two owner-only tools that write and approve the shop's own rules, and the one that shows them (step 39 of Part II). A
// draft is never served. The approval is asked in the app's own form, re-reads the role and is audited.
import { z } from "zod";
import { may } from "../auth/roles.ts";
import { checkRules, NotPersonal, renderShopRules, SHOP_RULES_URI, ShopRulesInput, type ShopRulesStore } from "../records/ksor/shop-rules.ts";
import { no, shape, tool } from "./define.ts";

export type RulesEnv = {
  store: ShopRulesStore;
  /** Writes the approval to the company's audit log. */
  audit(companyId: string, actor: string, detail: Record<string, string | number>): Promise<void>;
  /** Re-reads the person's role now (database), before an approval. */
  currentRole(companyId: string, userId: string): Promise<string | undefined>;
};
const approveAnswer = z.object({ answer: z.enum(["yes", "no"]).describe("haan = yes, nahi = no") });

export const shopRulesTools = [
  tool("rules", {
    name: "set_shop_rules", title: "Write the shop's own rules (draft)", action: "set_shop_rules", readOnlyHint: false, destructiveHint: false, idempotentHint: false,
    description: "Saves the owner's udhaar limit and rules as a new DRAFT version of this shop's skill. A draft is not used until the owner approves it with approve_shop_rules.",
    input: ShopRulesInput, output: shape({ version: z.number(), state: z.string() }),
    async run(sk, input, { ctx }) {
      try { checkRules(input); } catch (e) { if (e instanceof NotPersonal) return no(e.message); throw e; }
      const d = await sk.store.draft(ctx, input);
      return { text: `Draft version ${d.version} saved. It is not used until the owner approves it (approve_shop_rules with version ${d.version}).\n\n${renderShopRules(d)}`, data: { version: d.version, state: d.state } };
    },
  }),
  // My choice (18 Dec 2026): Claude and ChatGPT didn't read skills over the extension in my test, so a tool shows the approved rules.
  tool("rules", {
    name: "show_shop_rules", title: "Show the shop's approved rules", action: "show_shop_rules", readOnlyHint: true, destructiveHint: false, idempotentHint: true,
    description: "Shows this shop's udhaar limit and the owner's own rules, as last approved by the owner. Use when the owner asks what the shop's rules are, or before proposing udhaar. A draft that isn't approved is never shown.",
    input: z.strictObject({}), output: shape({ approved: z.looseObject({ version: z.number() }).nullable() }),
    async run(sk, _, { ctx }) {
      const r = await sk.store.latestApproved(ctx.companyId);
      return r
        ? { text: renderShopRules(r), data: { approved: { version: r.version, udhaarLimit: r.udhaarLimit, rules: r.rules } } }
        : { text: "This shop has no approved rules yet. The owner can write them with set_shop_rules and approve them with approve_shop_rules.", data: { approved: null } };
    },
  }),
  tool("rules", {
    name: "approve_shop_rules", title: "Approve the shop's rules", action: "approve_shop_rules", readOnlyHint: false, destructiveHint: false, idempotentHint: true,
    description: "Asks the owner, in the app's own form, to approve a draft version of the shop's rules. Only after their yes is it served to the shop's AI apps. You cannot answer for the owner.",
    input: z.strictObject({ version: z.number().int().positive() }), output: shape({ version: z.number(), state: z.string() }),
    async run(sk, { version }, { ctx }, person) {
      const draft = await sk.store.latestDraft(ctx.companyId), waits = { version, state: "draft" };
      if (!draft || draft.version !== version) return no("That version is not the latest draft (wrong number, already approved, or a newer draft exists).");
      const said = person.said("approve", approveAnswer);
      if (!said && !person.canAsk) return { text: `This AI app can't show the owner a yes/no form, so version ${version} was not approved and stays a draft. Approve it in an app that shows the form.`, data: { ...waits, reason: "no_form_in_this_app" } };
      if (!said) {
        const message = `Shop rules version ${version}: limit ${draft.udhaarLimit ? `Rs ${draft.udhaarLimit}` : "none"}, ${draft.rules.length} rule(s). Approve?`;
        return { text: message, ask: { key: "approve", message, schema: approveAnswer } };
      }
      if (said.answer !== "yes") return { text: "Not approved. The draft stays a draft.", data: waits };
      if (!may((await sk.currentRole(ctx.companyId, ctx.userId)) as never, "approve_shop_rules")) return no("Not allowed: only the shop's owner can do this.");
      const r = await sk.store.approve(ctx, version);
      if (!r) return no("That draft is no longer waiting.");
      await sk.audit(ctx.companyId, ctx.userId, { what: "skill", skill: "shop-rules", version });
      return { text: `Approved. Version ${version} is now served as ${SHOP_RULES_URI}.`, data: { version, state: "approved" } };
    },
  }),
];
