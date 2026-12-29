// What the owner's signature does about money (step 19): it writes down a mandate, or moves the pay switch. Nothing is paid here. The
// policy calls this like any other place that acts: prepare says what the option means now, and perform writes it once.
import { MandateParams, OpenMandate, ClosedMandate, SwitchParams } from "../contracts/commerce.ts";
import { keepReceiptTx, receiptTx } from "../autonomy/ledger.ts";
import { canonical, revisionHash, sha256, type OwnRecords, type Preparation, type SourceVersions } from "../records/dsor/policy/actions.ts";
import type { Receipt } from "../records/dsor/policy/sandbox.ts";
import { local } from "../wake/schedule.ts";
import { addDays } from "../contracts/commerce.ts";
import { seen } from "./books.ts";
import { contractOf, PAY_DUTY, rs, SIGN, TURN, type CommerceDeps } from "./deps.ts";
import { look } from "./pay.ts";
import { approvalBehindTx, lockTx, payeeTx, signTx, switchTx, turnTx } from "./store.ts";

class No extends Error {}
export function moneyRecords(d: CommerceDeps, org: string): OwnRecords {
  const receipt = (r: Awaited<ReturnType<typeof receiptTx>>): Receipt | undefined => r && { receipt_id: `own-${r.action_key}`, tenant: org, action_key: r.action_key, action: r.action, params: r.params, done_at: new Date(r.at).toISOString() };
  return {
    async prepare(_me, t, optionId, now): Promise<Preparation> {
      const no = (reason: string): Preparation => ({ ok: false, reason }), o = (t.latest.options as { id: string; kind: string; payment?: string; revision?: number; to?: string }[]).find((x) => x.id === optionId)!;
      const c = d.book.get(org), today = local(Date.parse(now), "Asia/Karachi").date;
      if (!c || t.duty !== PAY_DUTY) return no("this duty has no such option");
      const made = async (action: string, params: Record<string, unknown>, sources: SourceVersions, say: string, amountPkr: number): Promise<Preparation> => ({ ok: true, option: o, actions: [{ action, params, sources, say, amountPkr, hash: await revisionHash({ tenant: org, duty: t.duty, task: t.id, revision: t.currentRevision, option: o.id, action, params, sources }) }] });
      if (o.kind === "pay_switch") {
        const from = (await d.db.withTenant(org, switchTx)) ?? "off", to = o.to === "on" ? "on" : "off";
        if (from === to) return no(`the pay switch is ${to} already`);
        return made(TURN, SwitchParams.parse({ from, to }), [["pay-switch", from]], to === "on" ? `Turn the pay switch on (test mode). From then on I may pay a supplier you have signed for, and take a payment of Ledger Desk's invoice. Each payment still needs your own signature` : "Turn the pay switch off. From then on no money moves through me, whatever was signed", 0);
      }
      if (o.kind === "open_mandate") {
        const x = c.pays.open;
        if (!x) return no("this company allows no open mandate: every payment needs its own signature");
        const says = OpenMandate.parse({ kind: "open", payees: x.payees, each_pkr: x.each_pkr, total_pkr: x.total_pkr, expires_at: `${addDays(today, x.days)}T23:59:59+05:00` });
        return made(SIGN, says, [["commerce", (await sha256(canonical(c))).slice(0, 16)]], `Let me pay these suppliers without asking each time, until ${says.expires_at.slice(0, 10)}: ${x.payees.join(", ")}. At most ${rs(x.each_pkr)} at once and ${rs(x.total_pkr)} together. Only bills you have approved, on the dates you approved`, x.total_pkr);
      }
      const r = (await look(d, org, await seen(await d.sources(org), now), o.payment))[0];
      if (!r || r.p.taskId !== t.id) return no("I know no such payment");
      const { p, facts, no: why } = r;
      if (p.state !== "staged" || p.revision !== o.revision) return no("this payment changed since, so this question is out of date");
      if (facts.mandate?.says.kind === "closed" && !facts.mandate.ended && !facts.mandate.wrong) return no("you have signed for this already");
      // Everything but the signature has to hold now, or there would be nothing true to sign.
      if (why && why.rule !== "mandate" && why.rule !== "date") return no(why.reason);
      const token = (await d.db.withTenant(org, (q) => payeeTx(q, p.supplier, p.payeeVersion)))!.token;
      const says = ClosedMandate.parse({ kind: "closed", payment: p.id, revision: p.revision, hash: p.hash, invoice: p.invoice, supplier: p.supplier, amount_pkr: p.amountPkr, payee: token, payee_version: p.payeeVersion, pay_on: p.payOn, left_pkr: facts.left_pkr, expires_at: `${p.payOn}T${c.pays.cut_off}:00+05:00` });
      return made(SIGN, says, [[p.id, p.hash.slice(0, 16)]], `Pay ${p.supplier} ${rs(p.amountPkr)} for ${p.invoice} on ${p.payOn} (test mode), to the payment details that ${(await d.db.withTenant(org, (q) => payeeTx(q, p.supplier, p.payeeVersion)))!.by} wrote down (version ${p.payeeVersion}). ${rs(says.left_pkr)} would stay. If less would stay on the day, I ask you again`, p.amountPkr);
    },
    async perform(action, a) {
      try {
        return await d.db.withTenant(org, async (q) => {
          await lockTx(q, org);
          const by = await approvalBehindTx(q, a.action_key), at = a.as_of;
          if (!by) throw new No("no approval stands behind this");
          const who = { person: by.approved_by, approval: by.id, at };
          if (action === TURN) {
            const x = SwitchParams.parse(a.params);
            if (((await switchTx(q)) ?? "off") !== x.from) throw new No("the switch was moved a moment ago");
            await turnTx(q, x.to, who);
          } else if (action === SIGN) await signTx(q, MandateParams.parse(a.params), who);
          else throw new No("I keep no such records here");
          if (!(await keepReceiptTx(q, { action_key: a.action_key, action, params: a.params, at }))) throw new No("it was done already");
          return { receipt: receipt(await receiptTx(q, a.action_key))! };
        });
      } catch (e) { if (e instanceof No) return { refused: e.message }; throw e; }
    },
    receipt: (key) => d.db.withTenant(org, async (q) => receipt(await receiptTx(q, key))),
  };
}
