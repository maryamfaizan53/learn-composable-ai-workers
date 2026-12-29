import type { AutonomyDeps } from "../autonomy/deps.ts";
import type { Commerce } from "../contracts/commerce.ts";
import type { Signer } from "../inbox/evidence.ts";
import type { IntakeLog } from "../intake/log.ts";
import type { CommerceBook } from "./company-file.ts";
import type { PayProvider } from "./provider.ts";

export type CommerceDeps = Pick<AutonomyDeps, "db" | "records" | "duties" | "gate" | "now" | "sources" | "trace"> & {
  /** The autonomy ledger as the gate reads it: a wrong payment takes a rung away. */
  autonomy: AutonomyDeps;
  book: CommerceBook;
  provider(org: string): PayProvider;
  /** Checks what a person signed. It is asked for each payment again. */
  signer(org: string): Signer;
  roleOf(org: string, user: string): Promise<string | undefined>;
  log?: IntakeLog;
  /** Tests only: what happens between the decision and the call. */
  before?: { pay?(): Promise<void> };
};
export const PAY_DUTY = "pay-approved", RECONCILE_DUTY = "reconcile-money", SETTLE_DUTY = "settle-own-invoices";
export const PROPOSE = "propose-payment", PAY = "pay-by-mandate", SIGN = "sign-mandate", TURN = "turn-pay-switch", COMPLETE = "complete-checkout";
export const rs = (n: number) => `Rs ${n.toLocaleString("en-US")}`;
export class NoCommerce extends Error {}
export const contractOf = (d: Pick<CommerceDeps, "book">, org: string): Commerce => { const c = d.book.get(org); if (!c) throw new NoCommerce("this company has no commerce contract"); return c; };
/** One line for a person, once for each thing that happened. */
export const tell = (d: CommerceDeps, org: string, duty: string, key: string, text: string, kind: "warning" | "brief" = "warning") =>
  d.records.addInboxEntry(org, { actionKey: `${duty}:${key}`.slice(0, 400), taskId: null, revision: null, kind, text, deliverAt: d.now(), why: "money" }, { duty, spendKey: duty });
