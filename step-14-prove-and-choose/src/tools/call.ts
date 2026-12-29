// The one way a tool runs, on both exposures (step 6): the arguments are checked, authorize() is asked, then the handler. A
// handler can't be reached any other way (scripts/check-architecture.sh), so none can forget to ask.
import { ActionRefused, orgsIn, refusalText } from "../role/gate.ts";
import { Refused } from "../records/dsor/book-door.ts";
import { NOBODY, type Answer, type Env, type Person, type Tool } from "./define.ts";

export type Outcome = "ok" | "refused" | "error";
export type Called = { tool: string; args: Record<string, unknown>; outcome: Outcome; answer?: Answer };
export type OnCall = (c: Called) => void;

export async function callTool(t: Tool, env: Env, given: unknown, o: { person?: Person; onCall?: OnCall } = {}): Promise<Answer> {
  const args = (given ?? {}) as Record<string, unknown>;
  const done = (outcome: Outcome, answer?: Answer) => { o.onCall?.({ tool: t.name, args, outcome, ...(answer ? { answer } : {}) }); return answer!; };
  try {
    const input = t.input.safeParse(args);
    if (!input.success) return done("error", { isError: true, text: `These arguments don't fit: ${input.error.issues.map((i) => `${i.path.join(".") || "input"}: ${i.message}`).join("; ")}` });
    // The facts are read again before anything that changes something, not only once a run.
    const may = await env.run.check({ name: t.action, orgs: orgsIn(args) }, { fresh: !t.readOnlyHint });
    if (may.decision !== "allow" && !t.evenIfRefused) throw new ActionRefused(t.action, may);
    return done("ok", await t.run(env, input.data, o.person ?? NOBODY));
  } catch (e) {
    if (e instanceof ActionRefused) return done("refused", { isError: true, text: refusalText(e.message) });
    if (e instanceof Refused) return done("refused", { isError: true, text: `Not allowed: ${e.message}` });
    done("error");
    throw e;
  }
}
