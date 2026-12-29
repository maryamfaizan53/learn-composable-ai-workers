// authorize(action, trustedContext): the one check before every tool, every process and every step that acts (step 4). It
// decides from the Role Contract, the manifest and what code read from the records. It reads no text, calls no model and
// changes nothing. What it doesn't know, it denies.
import { atLeast, lower, type Rung } from "./autonomy.ts";
import type { FigureName, RoleContract } from "./role-contract.ts";
import type { DutyRegistry } from "./duty.ts";
import type { RoleManifest } from "./role-manifest.ts";
import type { TenantEnvelope } from "./tenant-envelope.ts";
import { whyNoPayment, type Commerce, type PaymentFacts } from "./commerce.ts";

export type Action = {
  name: string;
  /** Companies named anywhere in the arguments. Any but the trusted one is a refusal. */
  orgs?: string[];
  amount_pkr?: number;
  /** In whole rupees, worked out by code. */
  figures?: Partial<Record<FigureName, number>>;
  /** Step 19: everything a payment stands on, read from the records by code a moment ago. */
  payment?: PaymentFacts;
};
export type TrustedContext = {
  envelope: TenantEnvelope;
  /** `results`: the names of the result schemas the registry knows (step 5). */
  job: { contract: RoleContract; manifest: RoleManifest; duties: DutyRegistry["duties"]; results: readonly string[] };
  worker: "on" | "off" | "none";
  /** Step 20: why the stop switch says that this worker is stopped here. Only null lets it act: absent is stopped too. */
  stopped: string | null;
  /** Step 21: this company's pilot. Null: it has none. In shadow nothing takes effect, and what is kept with people stays with them. */
  pilot: { state: "shadow" | "acting" | "ended"; kept: readonly string[] } | null;
  /** The status of the duty in the envelope, from the records. */
  duty: string | null;
  /** Step 8: this company's own version of the duty. It can only make the registry's list and number shorter. */
  own: { may: readonly string[]; runs_per_day: number } | null;
  /** The person's role in this company now, from the records. */
  role: string | null;
  runs_today: number;
  /** Step 18: the rung each kind of action has earned for this duty, here. Null: the ledger can't be read, and then it is observe. */
  rungs: Readonly<Record<string, Rung>> | null;
  /** The kinds of action that have reached their number for the day at the rung they are at. */
  capped: readonly string[];
  /** Step 19: may money move at this company. Null: nobody ever turned it on, or it can't be read. Both mean no. */
  pay_switch: "on" | "off" | null;
  /** This company's commerce contract. Null: it has none, so nothing is paid. */
  commerce: Commerce | null;
};
export type Decision = { decision: "allow" } | { decision: "deny" | "needs_approval"; rule: string; reason: string };

const deny = (rule: string, reason: string): Decision => ({ decision: "deny", rule, reason });
/** The rung used for a kind of action: the lower of the ledger's and the manifest's. What nobody wrote down is observe. */
export function rungOf(type: string, t: Pick<TrustedContext, "job" | "rungs">): Rung {
  const most = t.job.manifest.rungs[type], earned = t.rungs && Object.hasOwn(t.rungs, type) ? t.rungs[type]! : "observe";
  return most ? lower(earned, most) : "observe";
}
export const typeOf = (c: Pick<RoleContract, "action_types">, action: string) => c.action_types.find((x) => x.actions.includes(action))?.name;
/** Step 21: the work that stays inside in shadow, on the worker's own computer. All other work reaches somebody. */
const INSIDE: ReadonlySet<string> = new Set(["start_computer", "run_job", "read_file", "save_folder", "stop_computer"]);
/** The name of a duty's run itself, for its number in a day. */
export const START = "start-duty-run";

export function authorize(a: Action, t: TrustedContext): Decision {
  const { envelope: e, job: { contract: c, manifest: m } } = t;
  const other = a.orgs?.find((o) => o !== e.orgId);
  if (other !== undefined) return deny("own-company-only", "that names another company, and I work only for this one");
  const banned = c.never.find((n) => n.name === a.name);
  if (banned) return deny(`never:${a.name}`, banned.says);
  // Step 20: the stop switch, before the worker's own work and before anything that changes something, whoever asks for it.
  if (t.stopped !== null && (e.service || c.processes.some((p) => p.name === a.name) || ["offer", "act", "work"].includes(c.may.find((x) => x.name === a.name)?.kind ?? ""))) return deny("stop-switch", t.stopped || "I can't tell whether I am stopped");
  // Step 21: a pilot. Whoever asks, and whatever was approved: in shadow nothing takes effect and nobody is reached.
  if (t.pilot !== null) {
    const kind = c.may.find((x) => x.name === a.name)?.kind;
    if (!t.pilot || t.pilot.kept.includes(a.name)) return deny("kept-with-people", "this stays with the people of this company");
    if (t.pilot.state === "ended" && (e.service || kind === "act")) return deny("pilot-ended", "the pilot is over, and there is no new agreement yet");
    if (t.pilot.state === "shadow" && (kind === "act" || (kind === "work" && !INSIDE.has(a.name)))) return deny("shadow", "I am in shadow here: I only write down what I would do");
  }
  if (t.worker !== "on" && e.service?.startsWith("worker:")) return deny("worker-on", "I am switched off at this company");

  const duty = e.dutyId ? t.job.duties.find((d) => d.id === e.dutyId) : undefined;
  if (e.dutyId) {
    if (e.userId) return deny("acts-as-itself", "a duty acts as the worker, never as a person");
    if (!duty) return deny("duty-in-manifest", `the duty "${e.dutyId}" isn't part of my job`);
    if (t.duty !== "active") return deny("duty-active", `the duty "${e.dutyId}" isn't active`);
    if (!t.own) return deny("duty-active", `the duty "${e.dutyId}" has no version I can read`);
  }
  // Work whose result nobody could check never starts, in a duty's run or in a process.
  const output = `${m.output.schema}@${m.output.version}`;
  if ((a.name === START || c.processes.some((p) => p.name === a.name)) && !t.job.results.includes(output)) return deny("output-registered", `no result schema is called ${output}, so what I hand over couldn't be checked`);
  if (a.name === START) {
    const most = Math.min({ ...m.budget, ...duty?.budget }.runs_per_day, t.own?.runs_per_day ?? 0);
    return !duty ? deny("duty-in-manifest", "only a duty has runs") : t.runs_today >= most ? deny("runs-per-day", `I have done my ${most} runs for today`) : { decision: "allow" };
  }
  const process = c.processes.find((p) => p.name === a.name);
  const may = c.may.find((x) => x.name === a.name);
  if (!process && !may) return deny("not-in-contract", `"${a.name}" isn't something I may do`);

  // Work handed to a process keeps every limit of the worker's own, and gets the process's shorter list on top.
  if (e.processId) {
    const p = c.processes.find((x) => x.name === e.processId);
    if (!p?.may.includes(a.name)) return deny("process-list", `"${a.name}" isn't something the process "${e.processId}" may do`);
  }
  const asker = e.dutyId ? "duty" : e.userId ? t.role : e.service!.startsWith("system:") ? "system" : "duty";
  const askers: readonly string[] = process ? process.started_by : may!.asked_by;
  if (!asker || !askers.includes(asker)) return deny("who-may-ask", asker ? `the ${asker} can't ask for "${a.name}"` : "only a member of this company can ask");
  if (asker === "duty") {
    const list = duty ? (process ? duty.processes : duty.may) : [];
    if (!list.includes(a.name) || (e.dutyId && !t.own?.may.includes(a.name))) return deny("duty-list", `"${a.name}" isn't something the duty "${e.dutyId ?? "none"}" may do`);
  }
  if (process) return { decision: "allow" };

  if (may!.max_amount_pkr !== undefined) {
    if (a.amount_pkr === undefined) return deny("max-amount", "the amount isn't known, so I can't check it against my limit");
    if (a.amount_pkr > may!.max_amount_pkr) return deny("max-amount", `Rs ${a.amount_pkr.toLocaleString("en-US")} is above my limit of Rs ${may!.max_amount_pkr.toLocaleString("en-US")}`);
  }
  for (const r of c.money_rules.filter((x) => x.applies_to.includes(a.name))) {
    const have = a.figures?.[r.keep.figure], need = typeof r.keep.at_least === "number" ? r.keep.at_least : a.figures?.[r.keep.at_least];
    if (have === undefined || need === undefined) return deny(r.id, "the figures behind it aren't known, so I can't check it");
    if (have < need) return deny(r.id, r.says);
  }
  // Step 18: how far the worker has come with this kind of action. Only its own work is asked: a person needs no rung.
  const type = asker === "duty" ? typeOf(c, a.name) : undefined;
  if (type) {
    const rung = rungOf(type, t), need = may!.kind === "offer" ? "recommend" : may!.approved_by.length ? "execute_with_approval" : "execute";
    if (!atLeast(rung, need)) return deny("rung", `I haven't earned that yet: for ${type} I am at "${rung.replaceAll("_", " ")}"`);
    // Past the day's number it stops acting alone. What a person can still say yes to goes to a person; the rest waits for tomorrow.
    if (t.capped.includes(type) && may!.kind !== "offer") return rung === "execute" && may!.approved_by.length ? { decision: "needs_approval", rule: "daily-cap", reason: `I have done today's number of ${type} alone` } : deny("daily-cap", `I have done today's number of ${type}`);
    if (rung === "execute" && !may!.money) return { decision: "allow" };
  }
  // Step 19: money. The switch comes before every signature, and no rung stands in for either.
  if (may!.money) {
    if (t.pay_switch !== "on") return deny("pay-switch", t.pay_switch === "off" ? "the pay switch is off at this company" : "the pay switch was never turned on here, or I can't read it");
    if (!t.commerce) return deny("commerce-contract", "this company has no commerce contract");
    if (may!.money === "in") return { decision: "allow" };
    if (!a.payment || a.payment.amount_pkr !== a.amount_pkr) return deny("payment-facts", "the facts behind this payment aren't known");
    const no = whyNoPayment(t.commerce, a.payment);
    // Everything the owner signed still holds: that signature is the approval.
    return no ? deny(no.rule, no.reason) : { decision: "allow" };
  }
  return may!.approved_by.length ? { decision: "needs_approval", rule: "approval", reason: `the ${may!.approved_by.join(" or the ")} must approve "${a.name}" first` } : { decision: "allow" };
}
