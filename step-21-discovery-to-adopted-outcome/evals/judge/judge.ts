// Step 11: one verdict on one output for one criterion, from a separate model call. Its model and its rubric version are on the
// verdict and on its span. Nothing it says can turn a failed code check into a pass (evals/score.ts runs first and alone decides).
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { Rubric, Said, Verdict, type Criterion, type Output } from "../../src/contracts/judge.ts";
import type { Tracer } from "../../src/observability/tracer.ts";
import { dataBlock, DATA_RULE } from "../../src/quarantine/data-block.ts";

const at = (f: string) => new URL(f, import.meta.url);
export const FILES = { rubric: at("rubric.yaml"), outputs: at("outputs.jsonl"), labels: at("labels.jsonl"), verdicts: at("verdicts.jsonl"), report: at("calibration.md"), numbers: at("calibration.json") };
export const loadRubric = () => Rubric.parse(parse(readFileSync(FILES.rubric, "utf8")));

export const SYSTEM = `You check how one text reads, against one criterion. You are not its writer and you owe it nothing.
Judge only the criterion. Never judge whether a figure, a date or a name is right: code has done that already.
Say "unknown" when the text doesn't give you enough to decide. A guess is worse than "unknown".
${DATA_RULE}
Answer with one JSON object only: {"verdict": "pass" | "fail" | "unknown", "why": one short sentence}.`;
export const prompt = (o: Output, c: Criterion) => `Criterion: ${c.id}\npass: ${c.pass}\nfail: ${c.fail}\n${dataBlock("what it is about", o.about)}\n${dataBlock("the text to check", o.text)}`;

export type AskJudge = (system: string, user: string) => Promise<{ text: string } | { refused: string }>;
export type JudgeOf = { provider: string; model: string; ask: AskJudge; usage?: () => { tokensIn: number; tokensOut: number; costUsd: number } };

/** An answer that isn't the object asked for, or none at all, is an `unknown`: never a pass, never a fail. */
function read(r: Awaited<ReturnType<AskJudge>>): { verdict: Verdict["verdict"]; why: string } {
  if ("refused" in r) return { verdict: "unknown", why: `no answer (${r.refused})`.slice(0, 300) };
  try {
    return Said.parse(JSON.parse(r.text));
  } catch {
    return { verdict: "unknown", why: "its answer wasn't the object asked for" };
  }
}

export async function judgeOne(j: JudgeOf, rubric: Rubric, o: Output, c: Criterion, run: number, trace: Tracer): Promise<Verdict> {
  if (c.of !== o.of) throw new Error(`${c.id} is about a ${c.of}, not a ${o.of}`);
  const nothing = { tokensIn: 0, tokensOut: 0, costUsd: 0 }, before = j.usage?.() ?? nothing;
  let said: ReturnType<typeof read> | undefined;
  await trace.child(`chat judge ${j.model}`, () => {
    const now = j.usage?.() ?? nothing;
    return {
      "gen_ai.operation.name": "chat", "gen_ai.provider.name": j.provider, "gen_ai.request.model": j.model, "gen_ai.usage.input_tokens": now.tokensIn - before.tokensIn, "gen_ai.usage.output_tokens": now.tokensOut - before.tokensOut,
      "bricks.cost_usd": now.costUsd - before.costUsd, "bricks.judge.rubric": rubric.version, "bricks.judge.criterion": c.id, "bricks.judge.verdict": said!.verdict,
    };
  }, async () => { said = read(await j.ask(SYSTEM, prompt(o, c)).catch((e) => ({ refused: e instanceof Error ? e.name : "error" }))); });
  return Verdict.parse({ output: o.id, criterion: c.id, ...said!, model: `${j.provider}:${j.model}`, rubric: rubric.version, run });
}
