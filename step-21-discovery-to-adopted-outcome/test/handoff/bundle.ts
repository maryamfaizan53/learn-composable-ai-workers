// Joins the close worker's half as a file of its own, the way its deploy does: with its own job, picked by the build condition.
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
export async function closeHalf(): Promise<typeof import("./close-side.ts")> {
  const { build } = createRequire(createRequire(join(ROOT, "package.json")).resolve("wrangler"))("esbuild") as { build(o: object): Promise<{ outputFiles: { text: string }[] }> };
  const out = await build({
    entryPoints: [join(ROOT, "test/handoff/close-side.ts")], absWorkingDir: ROOT, bundle: true, write: false, logLevel: "silent", format: "esm", target: "es2024", platform: "node",
    conditions: ["close-worker"], keepNames: true, packages: "external", loader: { ".html": "text", ".txt": "text", ".sql": "text" },
  });
  // Beside node_modules, so the packages left out of it are found.
  const dir = join(ROOT, "node_modules/.cache/handoff"), file = join(dir, `close-${process.pid}.mjs`);
  mkdirSync(dir, { recursive: true });
  writeFileSync(file, out.outputFiles[0]!.text);
  return createRequire(import.meta.url)(file);
}
