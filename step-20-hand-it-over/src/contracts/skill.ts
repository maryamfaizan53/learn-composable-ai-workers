// The skill contract (step 6): a folder skills/<name>/ with a SKILL.md in the Agent Skills format (agentskills.io). Our three
// fields sit under `metadata`, the place that format gives to anyone's own keys, so any runtime can still load the file.
import { z } from "zod";

export const SkillMeta = z.strictObject({
  name: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(64),
  description: z.string().min(1).max(1024),
  metadata: z.strictObject({
    /** Changes whenever the text does. */
    version: z.string().regex(/^\d+$/),
    /** The knowledge document it encodes, and the version of it. A skill never holds a rule that isn't in one. */
    ksor_document: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
    ksor_version: z.string().regex(/^\d+$/),
  }),
});
export type SkillMeta = z.infer<typeof SkillMeta>;
/** One skill as every exposure sees it. */
export type SkillFile = SkillMeta & { uri: string; text: string };
