// The skills of one company (step 6): the approved shared ones and this company's latest approved shop rules, and nothing else.
// Both exposures come from skillsOf(): Skills over MCP (SEP-2640, through the SDK's SkillsExtension) and the in-process list. The
// server is built per request for one verified member, so a draft, another shop's skill or an unknown URI is "not served".
// Results are marked private with no reuse (ttl 0), because the shop's skill depends on who is asking.
import { SkillsExtension, skillEntry, type SkillSource } from "@modelcontextprotocol/server/ext/skills";
import type { McpServer } from "@modelcontextprotocol/server";
import type { SkillFile } from "../contracts/skill.ts";
import { SHARED_SKILLS, type SharedSkill } from "./shared.ts";
import { shopRulesSkill, type ShopRules } from "../records/ksor/shop-rules.ts";

export const SKILL_PREFIX = "ledger-desk";
const uriOf = (path: string) => `skill://${path}/SKILL.md`;

export async function skillsOf(opts: { shared?: SharedSkill[]; shopRules: () => Promise<ShopRules | undefined> }): Promise<SkillFile[]> {
  const out: SkillFile[] = (opts.shared ?? SHARED_SKILLS).filter((s) => s.approved !== null).map(({ approved: _, ...s }) => ({ ...s, uri: uriOf(`${SKILL_PREFIX}/${s.name}`) }));
  const mine = await opts.shopRules();
  if (mine && mine.state === "approved") out.push(shopRulesSkill(mine));
  return out;
}

export function createLedgerSkillSource(opts: Parameters<typeof skillsOf>[0]): SkillSource {
  const entries = async () => Promise.all((await skillsOf(opts)).map(async (s) => ({ s, entry: await skillEntry(s.uri.slice("skill://".length, -"/SKILL.md".length), { "SKILL.md": s.text }) })));
  return {
    async list() { return { skills: (await entries()).map((e) => e.entry) }; },
    async get(uri) { return (await entries()).find((e) => e.entry.uri === uri)?.entry; },
    async read(uri) {
      const s = (await skillsOf(opts)).find((x) => x.uri === uri);
      return s && { text: s.text, mimeType: "text/markdown" };
    },
  };
}

export function attachSkills(server: McpServer, source: SkillSource) {
  new SkillsExtension({ source, cacheHint: { ttlMs: 0, cacheScope: "private" } }).attach(server);
}
