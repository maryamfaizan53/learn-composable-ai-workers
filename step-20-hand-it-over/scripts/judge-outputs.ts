// Step 11: picks the outputs for labelling from the recorded runs of real models: all 24 answers of level 0, and 20 of the
// classifier's reasons, spread over its classes and providers. By position, never by how good one is: nobody chose the easy ones.
//   npm run judge:outputs
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { parse } from "yaml";
import { Output } from "../src/contracts/judge.ts";

const ROOT = new URL("../evals/", import.meta.url);
const json = (f: string) => JSON.parse(readFileSync(new URL(f, ROOT), "utf8"));
const out: Output[] = [];

const day = json("recorded/reference-day-level0.json") as { provider: string; model: string; runs: Record<string, { question: string; answer: string }[]> };
for (const [id, runs] of Object.entries(day.runs)) runs.forEach((r, i) => out.push(Output.parse({ id: `${id}-${i + 1}`, of: "answer", about: r.question, text: r.answer, from: `${day.provider}, ${day.model}` })));

const cases = parse(readFileSync(new URL("cases/qualification/classify-events.yaml", ROOT), "utf8")).cases as { id: string; user?: string; input?: unknown }[];
const about = (id: string) => { const c = cases.find((x) => x.id === id) as Record<string, unknown> | undefined; return typeof c?.user === "string" ? c.user : JSON.stringify(c?.input ?? c?.prompt ?? id); };
type Row = { case_id: string; run: number; answer: { text?: string } };
const reasons = readdirSync(new URL("recorded/qualification/", ROOT)).filter((f) => f.endsWith("classify-events.json")).sort().flatMap((f) => {
  const d = json(`recorded/qualification/${f}`) as { provider: string; model_id: string; runs: Row[] };
  return d.runs.filter((r) => r.run === 1).flatMap((r) => {
    try { const x = JSON.parse(r.answer.text ?? "") as { class: string; reason: string }; return [{ key: `${d.provider}-${r.case_id}`, about: about(r.case_id), text: `${x.class}: ${x.reason}`, from: `${d.provider}, ${d.model_id}` }]; } catch { return []; }
  });
});
for (let i = 0; i < 20; i++) { const r = reasons[Math.floor((i * reasons.length) / 20)]; out.push(Output.parse({ id: `why-${r.key}`, of: "reason", about: r.about, text: r.text, from: r.from })); }

writeFileSync(new URL("judge/outputs.jsonl", ROOT), out.map((o) => JSON.stringify(o)).join("\n") + "\n");
console.log(`${out.length} outputs: ${out.filter((o) => o.of === "answer").length} answers, ${out.filter((o) => o.of === "reason").length} reasons. No recorded run holds a draft a model wrote.`);
