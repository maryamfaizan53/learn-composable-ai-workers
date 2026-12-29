// Shared skills (how Ledger Desk works, for every shop). The files are in skills/<name>/SKILL.md; `npm run build:skills` puts
// them in a module, because a Worker has no file system. A skill is served ONLY when that version is approved here: a domain
// rule needs a qualified professional's signature, and a product guide needs my yes. Git holds who approved what and when.
import type { SkillMeta } from "../contracts/skill.ts";
import { SKILL_FILES } from "./shared.generated.ts";

/** null = a draft, which no customer's AI app ever sees. */
export type Approval = null | { by: "accountant" | "founder"; on: string; version: string; note?: string };
export type SharedSkill = SkillMeta & { text: string; approved: Approval };

export const APPROVALS: Record<string, Approval> = {
  "using-ledger-desk": { by: "founder", on: "2026-12-16", version: "1", note: "co-founder's draft; founder's \"1, haan\" (16 Dec 2026, 19:28 UTC). Step 6 added two lines of front matter and changed no word of the text" },
  "business-or-personal": null, // the founding partner approved the text (11 Dec 2026); NOT signed by a qualified accountant yet
  "panel-claims": null, // step 15: a clinic's. Nobody who works in one has read it yet
  "month-end-close": null, // step 6: the words of Part II's live test of the computer, as a skill for the first time. Waits for my yes
};
export const SHARED_SKILLS: SharedSkill[] = SKILL_FILES.map((s) => {
  const a = APPROVALS[s.name] ?? null;
  // A yes is for the version it was given to. A newer text waits for its own.
  return { ...s, approved: a && a.version === s.metadata.version ? a : null };
});
