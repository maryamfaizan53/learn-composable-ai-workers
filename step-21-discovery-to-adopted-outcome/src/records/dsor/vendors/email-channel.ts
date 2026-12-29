// Email as a channel of the human gateway (step 8): the same sender as every email of the worker, to the person's own verified
// address. The company's members name the address; the principal must list it too, or sendAsWorker refuses it.
import type { Send } from "../../../inbox/gateway.ts";
import { NotSent } from "../../../inbox/gateway.ts";
import { principalOf } from "../../../identity/principals.ts";
import type { TenantDb } from "../../db/types.ts";
import { sendAsWorker, type SendDeps } from "../email-out.ts";

async function addressOf(db: TenantDb, org: string, userId: string): Promise<string | undefined> {
  const p = await principalOf(db, org);
  if (p?.accountable.userId === userId) return p.accountable.email;
  return db.withTenant(org, async (q) => (await q(`SELECT u."email" FROM "user" u JOIN "member" m ON m."userId" = u."id" WHERE m."organizationId" = $1 AND u."id" = $2`, [org, userId])).rows[0]?.email);
}
export const emailChannel = (d: SendDeps, company: (org: string) => string): Send => async (to, m) => {
  const address = await addressOf(d.db, to.org, to.userId);
  if (!address) throw new NotSent("no verified address");
  const r = await sendAsWorker(d, { actionKey: m.key, orgId: to.org, company: company(to.org), to: address, subject: "A message from your Ledger Desk worker", text: m.text, duty: m.duty, taskId: m.taskId, revision: m.revision });
  if (r.status === "sent") return { id: r.providerId };
  if (r.status === "refused" || r.status === "failed") throw new NotSent("reason" in r ? r.reason : r.error);
  throw new Error("unknown");
};
