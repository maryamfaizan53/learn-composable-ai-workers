// Step 12: what each kind of model work carries, and which providers a company's policy lets that go to. The port asks this
// before it looks at what a model can do or costs, for the first model and for every one that would stand in for it.
import { keptFrom, mayGoTo, ModelPolicy, type DataClass } from "../contracts/model-policy.ts";
import { Provider } from "./catalog.ts";
import { POLICY_DATA } from "./policies.generated.ts";
import type { PolicyOf } from "./port.ts";

/** Said by code for each task, never by the caller and never guessed from the text. A task without a line here reaches no model. */
export const CARRIES: Record<string, readonly DataClass[]> = {
  "watch-bills": ["balances", "bills", "messages"],
  "classify-events": ["balances", "bills", "messages"],
  "morning-brief": ["balances", "bills", "messages", "private-calendar"],
  "read-statement": ["bills"],
  "duty-changes": ["bills"],
  corrections: ["bills"],
  "owner-messages": ["customer-names"],
  learning: ["customer-names"],
  // Step 15, the clinic. Its patients and their notes have no task here, so nothing that holds one can be asked of a model.
  "clinic-brief": ["claims"],
  "match-remittance": ["claims"],
};

const all: ModelPolicy[] = POLICY_DATA.map((p) => ModelPolicy.parse(p)), fallback = all.find((p) => p.org === "default")!;
/** A company's own policy, or the one for companies that have none. */
export const policyFor = (orgId: string, among: readonly ModelPolicy[] = all): ModelPolicy => among.find((p) => p.org === orgId && p.org !== "default") ?? { ...fallback, org: orgId };

/** The owner's list of providers first, made shorter by what each class of data may go to. Neither can make the other longer. */
export const byClass = (owner: PolicyOf, among?: readonly ModelPolicy[]): PolicyOf => async (orgId, duty) => {
  const own = await owner(orgId, duty), may = mayGoTo(policyFor(orgId, among), CARRIES[duty] ?? []);
  return own?.filter((p) => may.includes(p));
};
/** For the words of a refusal. Empty: the classes don't keep it out. */
export const keptOut = (orgId: string, duty: string, provider: Provider): readonly DataClass[] => keptFrom(policyFor(orgId), CARRIES[duty] ?? [], provider);
