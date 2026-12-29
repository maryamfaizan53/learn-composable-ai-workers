// Every result schema this worker knows, by name and version. The manifest names the one its runs end in. An old version
// stays here, so what was recorded under it can still be read.
import { z } from "zod";
import { ClinicBillingResult } from "../contracts/clinic-result.ts";
import { CloseResult } from "../contracts/close-result.ts";
import { BookkeepingResult, resultOf, type Payload, type RunResult } from "../contracts/run-result.ts";

export const RESULTS: Record<string, z.ZodType<Payload>> = { "bookkeeping-result@1": BookkeepingResult, "clinic-billing-result@1": ClinicBillingResult, "close-result@1": CloseResult };
export const REGISTERED: readonly string[] = Object.keys(RESULTS);
/** A stored result, checked again with the schema it was written under. */
export function parseStored(name: string, value: unknown): RunResult<Payload> {
  if (!Object.hasOwn(RESULTS, name)) throw new Error(`no result schema is called ${name}`);
  return resultOf(RESULTS[name]).parse(value) as RunResult<Payload>;
}
/** What a runtime is told: made from the same schema, never written by hand. */
export const jsonSchemaOf = (schema: z.ZodType) => z.toJSONSchema(schema, { io: "input", unrepresentable: "any" });
