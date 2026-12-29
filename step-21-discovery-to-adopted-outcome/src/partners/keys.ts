// The vault's names of the keys between a company and its partners. Read from the file alone, so src/identity/ needs no contract check.
import type { Service } from "../identity/keys.ts";
import { FILES } from "#partner-files";

type Named = { company: string; partners: { calls: { key: string }; asks: { key: string } | null }[] };
export const partnerKeysOf = (orgId: string): Service[] =>
  ((FILES as Named[]).find((f) => f.company === orgId)?.partners ?? []).flatMap((p) => [p.calls.key, ...(p.asks ? [p.asks.key] : [])]) as Service[];
