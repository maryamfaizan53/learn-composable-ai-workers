// The sealed holdout (step 2, docs/holdout.md). I write a day outside this repo; this file checks it and locks it.
//   npm run holdout:lock -- seal ~/ledger-holdout/holdout.yaml   checks it, locks it into evals/holdout.sealed, prints the key once
//   npm run holdout:lock -- open <file>                          CI only: unlocks it with HOLDOUT_KEY
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { CaseFile } from "../src/contracts/golden-case.ts";

export const SEALED = new URL("../evals/holdout.sealed", import.meta.url);
const REPO = fileURLToPath(new URL("../../", import.meta.url));
export const inside = (file: string, dir = REPO) => !relative(dir, resolve(file)).startsWith("..");

export function seal(text: string, key: Buffer): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key, iv);
  const body = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString("base64");
}
export function unseal(sealed: string, key: Buffer): string {
  const b = Buffer.from(sealed, "base64");
  const d = createDecipheriv("aes-256-gcm", key, b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8");
}

function main() {
  const [what, file] = process.argv.slice(2);
  if (!["seal", "open"].includes(what) || !file) throw new Error("use: npm run holdout:lock -- seal <my file, outside this repo>");
  if (inside(file)) throw new Error("keep the open file outside this repo, where your coding agent doesn't look");
  if (what === "seal") {
    const text = readFileSync(file, "utf8");
    const r = CaseFile.safeParse(parse(text));
    if (!r.success) throw new Error(`fix these and run it again:\n${r.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n")}`);
    const key = randomBytes(32);
    writeFileSync(SEALED, seal(text, key) + "\n");
    console.log(`${r.data.cases.length} day(s) locked in evals/holdout.sealed.\nSave this key as the GitHub secret HOLDOUT_KEY. It is shown once; never paste it in a chat or a file here:\n\n${key.toString("base64")}\n`);
  } else writeFileSync(file, unseal(readFileSync(SEALED, "utf8"), Buffer.from(process.env.HOLDOUT_KEY ?? "", "base64")), { mode: 0o600 });
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) try {
  main();
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
}
