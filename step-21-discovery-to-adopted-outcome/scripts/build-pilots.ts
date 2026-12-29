// Puts the outcome contracts into the Worker, which can't read files at run time: field/OUTCOME-CONTRACT.yaml once it is written, and
// the rehearsal's. The text goes in whole, because its hash says which contract a pilot is on. npm run field:build. A test fails when stale.
import { readFileSync, writeFileSync } from "node:fs";
import { parse } from "yaml";
import { OutcomeContract } from "../src/field/outcome-contract.ts";

const ROOT = new URL("../", import.meta.url), OUT = new URL("src/field/contracts.generated.ts", ROOT);
export function pilotsSource(): string {
  const out: Record<string, string> = {};
  for (const path of ["field/rehearsal/OUTCOME-CONTRACT.yaml", "field/OUTCOME-CONTRACT.yaml"]) {
    const text = readFileSync(new URL(path, ROOT), "utf8"), x = parse(text);
    if (!x) continue; // not written yet
    out[OutcomeContract.parse(x).company] = text.replace(/\r\n/g, "\n");
  }
  return `// Written by scripts/build-pilots.ts from field/. Don't edit it.\nexport const PILOT_CONTRACTS: Record<string, string> = ${JSON.stringify(out, null, 2)};\n`;
}
if (process.argv[1]?.endsWith("build-pilots.ts")) writeFileSync(OUT, pilotsSource());
