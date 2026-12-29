// Step 11: I label the outputs, criterion by criterion, before the judge runs.   npm run judge:label -- --by <my name>
import { Label, Output, Verdict } from "../../src/contracts/judge.ts";
import { append, askAll, readLines, who, type Question } from "../label.ts";
import { FILES, loadRubric } from "./judge.ts";

const by = who(), rubric = loadRubric(), outputs = readLines(FILES.outputs, (x) => Output.parse(x)), labels = readLines(FILES.labels, (x) => Label.parse(x));
if (readLines(FILES.verdicts, (x) => Verdict.parse(x)).length) throw new Error("the judge has run already: a label made after its verdicts proves nothing. Move evals/judge/verdicts.jsonl away first");
const todo: Question[] = outputs.flatMap((o) => rubric.criteria.filter((c) => c.of === o.of && !labels.some((l) => l.output === o.id && l.criterion === c.id)).map((c) => ({
  key: `${o.id}|${c.id}`, show: `About:\n${o.about}\n\nThe worker wrote:\n${o.text}\n\n${c.id}\n  pass: ${c.pass}\n  fail: ${c.fail}`, ask: "Your verdict?", keys: { p: "pass", f: "fail", u: "unknown" },
})));
const n = await askAll(todo, (key, verdict) => { const [output, criterion] = key.split("|"); append(FILES.labels, Label.parse({ output, criterion, verdict, by, at: new Date().toISOString() })); });
console.log(`${n} labels kept. ${todo.length - n} to go.`);
