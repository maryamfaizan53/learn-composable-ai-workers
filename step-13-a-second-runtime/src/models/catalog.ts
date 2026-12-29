// The provider catalog (step 3). Every model the worker may call, with its exact pinned ID, its price and the
// abilities its docs claim, each dated. Claims are "documented": a vendor's page, never our evidence. What a model
// has shown on our cases lives in its qualification records, not here.
import { z } from "zod";

export const PROVIDERS = ["workers-ai", "groq-gateway", "anthropic"] as const;
/** Step 13: a provider that answers only inside a runtime of its own. The port still decides, reserves and logs; the runtime asks. */
export const ONLY_IN_A_RUNTIME: readonly string[] = ["anthropic"];
export const Provider = z.enum(PROVIDERS);
export type Provider = z.infer<typeof Provider>;

export const CatalogEntry = z.strictObject({
  provider: Provider,
  /** The exact ID the provider serves, pinned: never an alias such as "latest". */
  model_id: z.string().min(1).refine((id) => !/latest|preview-?alias/i.test(id), "pin an exact model ID, never an alias"),
  version: z.string().min(1), // a version or release date, as the docs give it, or "not stated"
  price_usd_per_mtok: z.strictObject({ input: z.number().nonnegative(), output: z.number().nonnegative() }),
  claims: z.strictObject({
    tools: z.boolean(),
    structured_output: z.boolean(),
    context_tokens: z.number().int().positive(),
    label: z.literal("documented"),
  }),
  source: z.url(),
  checked: z.iso.date(),
});
export type CatalogEntry = z.infer<typeof CatalogEntry>;

export const Catalog = z.array(CatalogEntry).refine(
  (es) => new Set(es.map((e) => `${e.provider}:${e.model_id}`)).size === es.length,
  "each provider and model ID appears once",
);

const WAI = "https://developers.cloudflare.com/workers-ai/platform/pricing/";
const GROQ = "https://console.groq.com/docs/models";
const CLAUDE = "https://platform.claude.com/docs/en/about-claude/models/overview";

/**
 * Prices were read on 22 December 2026 from the pages in `source` (Workers AI pricing page dated 14 Dec 2026;
 * Groq's model table). Context windows and tool/JSON claims come from Pi AI's generated catalog for the same IDs and
 * are only documented. Two facts were checked by hand (NOTES.md).
 */
export const CATALOG: CatalogEntry[] = Catalog.parse([
  { provider: "workers-ai", model_id: "@cf/openai/gpt-oss-120b", version: "not stated", price_usd_per_mtok: { input: 0.35, output: 0.75 }, claims: { tools: true, structured_output: true, context_tokens: 128000, label: "documented" }, source: WAI, checked: "2026-12-22" },
  { provider: "workers-ai", model_id: "@cf/openai/gpt-oss-20b", version: "not stated", price_usd_per_mtok: { input: 0.2, output: 0.3 }, claims: { tools: true, structured_output: true, context_tokens: 128000, label: "documented" }, source: WAI, checked: "2026-12-22" },
  { provider: "workers-ai", model_id: "@cf/zai-org/glm-4.7-flash", version: "4.7", price_usd_per_mtok: { input: 0.06, output: 0.4 }, claims: { tools: true, structured_output: true, context_tokens: 131072, label: "documented" }, source: WAI, checked: "2026-12-22" },
  { provider: "workers-ai", model_id: "@cf/meta/llama-4-scout-17b-16e-instruct", version: "not stated", price_usd_per_mtok: { input: 0.27, output: 0.85 }, claims: { tools: true, structured_output: true, context_tokens: 131000, label: "documented" }, source: WAI, checked: "2026-12-22" },
  { provider: "groq-gateway", model_id: "openai/gpt-oss-120b", version: "not stated", price_usd_per_mtok: { input: 0.33, output: 0.71 }, claims: { tools: true, structured_output: true, context_tokens: 131072, label: "documented" }, source: GROQ, checked: "2026-12-22" },
  { provider: "groq-gateway", model_id: "openai/gpt-oss-20b", version: "not stated", price_usd_per_mtok: { input: 0.17, output: 0.36 }, claims: { tools: true, structured_output: true, context_tokens: 131072, label: "documented" }, source: GROQ, checked: "2026-12-22" },
  // Step 13: list prices. A session of Claude Managed Agents also costs $0.08 for each hour it is running, so its bill is the runtime's own.
  { provider: "anthropic", model_id: "claude-opus-5-6", version: "5.6", price_usd_per_mtok: { input: 4, output: 20 }, claims: { tools: true, structured_output: true, context_tokens: 1000000, label: "documented" }, source: CLAUDE, checked: "2026-12-29" },
  { provider: "anthropic", model_id: "claude-sonnet-5-6", version: "5.6", price_usd_per_mtok: { input: 2, output: 10 }, claims: { tools: true, structured_output: true, context_tokens: 1000000, label: "documented" }, source: CLAUDE, checked: "2026-12-29" },
  { provider: "anthropic", model_id: "claude-haiku-5-5", version: "5.5", price_usd_per_mtok: { input: 0.1, output: 0.5 }, claims: { tools: true, structured_output: true, context_tokens: 1000000, label: "documented" }, source: CLAUDE, checked: "2026-12-29" },
]);

export function catalogEntry(provider: Provider, modelId: string, catalog = CATALOG): CatalogEntry | undefined {
  return catalog.find((e) => e.provider === provider && e.model_id === modelId);
}

/** What a request cost: the runtime's own bill where the provider answers only inside one, and otherwise its tokens at list price. */
export const billedUsd = (e: CatalogEntry, u: { input?: number; output?: number; cost?: { total?: number } }): number =>
  ONLY_IN_A_RUNTIME.includes(e.provider) && u.cost?.total ? u.cost.total : costUsd(e, u.input ?? 0, u.output ?? 0);

/** List-price cost of one request, from the catalog. */
export function costUsd(e: CatalogEntry, tokensIn: number, tokensOut: number): number {
  return (tokensIn * e.price_usd_per_mtok.input + tokensOut * e.price_usd_per_mtok.output) / 1_000_000;
}
