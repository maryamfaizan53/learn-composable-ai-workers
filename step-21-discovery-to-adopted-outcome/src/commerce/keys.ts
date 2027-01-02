// The name of the key that a company's own buying agent shows (step 19), from the same file as the rest of its commerce. It is apart
// from company-file.ts so that the worker's identity can name the key without loading the contract.
import type { Service } from "../identity/keys.ts";
import { FILES } from "#commerce-files";

export const buyerKeysOf = (orgId: string): Service[] =>
  (FILES as { company: string; earns?: { buyer?: { key: string } | null } }[]).filter((f) => f.company === orgId).flatMap((f) => (f.earns?.buyer ? [f.earns.buyer.key as Service] : []));
