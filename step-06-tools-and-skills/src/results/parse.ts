// parseResult(): the only code that reads what a runtime gave back (scripts/check-architecture.sh). It guesses nothing: no
// first line, no JSON picked out of prose, no other model asked to tidy up. What doesn't fit gets a name and goes to a person.
import type { z } from "zod";
import { RUN_RESULT_VERSION, type RunResult } from "../contracts/run-result.ts";

/** A runtime's answer before anything has read it. Each adapter fills it in and looks no further. */
export type RawOutput =
  | { stop: "done"; content: unknown }
  | { stop: "length"; content: unknown; tokens?: number }
  | { stop: "refusal"; reason?: string }
  /** `structured`: the runtime itself gave up on the schema after its own retries. */
  | { stop: "error"; error: string; structured?: boolean };
/** The raw words of an answer that didn't fit, for the person who looks at it. */
export type Keep = (raw: string, why: { status: string; code: string; reason: string }) => void;

/** The text of a message in the common content-parts form, or a value a runtime already parsed. */
export function textOf(content: unknown): string {
  if (typeof content === "string") return content.trim();
  if (Array.isArray(content)) return content.filter((p) => p?.type === "text").map((p) => p.text ?? "").join("").trim();
  return content === undefined || content === null ? "" : JSON.stringify(content);
}

/** The whole text as JSON, or nothing. No fence is stripped and nothing is cut out of a sentence. */
export function jsonOf(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

export function parseResult<T>(raw: RawOutput, schema: z.ZodType<T>, keep?: Keep): Exclude<RunResult<T>, { status: "quiet" }> {
  const no = <S extends "refused" | "needs_review" | "failed", C extends string>(status: S, code: C, reason: string, words = "") => {
    keep?.(words, { status, code, reason });
    return { version: RUN_RESULT_VERSION, status, code, reason: reason.slice(0, 1000) } as const;
  };
  if (raw.stop === "error") return no("failed", raw.structured ? "structured-output-failed" : "runtime-error", raw.error || "the runtime gave no reason", raw.structured ? raw.error : "");
  if (raw.stop === "refusal") return no("refused", "model-refused", raw.reason || "the model refused");
  const text = textOf(raw.content);
  if (raw.stop === "length") return no("needs_review", "cut-off", `the answer was cut off at ${raw.tokens ?? 0} tokens`, text);
  const value = jsonOf(text);
  if (value === undefined) return no("needs_review", "free-text", "the answer is not JSON", text);
  const r = schema.safeParse(value);
  if (!r.success) return no("needs_review", "invalid", r.error.issues.map((i) => `${i.path.join(".") || "answer"}: ${i.message}`).join("; "), text);
  return { version: RUN_RESULT_VERSION, status: "completed", payload: r.data };
}
