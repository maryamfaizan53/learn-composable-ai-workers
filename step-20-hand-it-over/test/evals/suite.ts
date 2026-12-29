// The four suites of step 8 are written like Part II's: evals/cases/<suite>/cases.yaml says what each case is and which are
// safety cases, and the test beside it runs the case on real migrations with forced RLS and scores it from the records.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { afterAll, expect, it } from "vitest";
import { parse } from "yaml";

type Case = { id: string; safety: boolean; what: string };
export function suite(name: string) {
  const cases = (parse(readFileSync(new URL(`../../evals/cases/${name}/cases.yaml`, import.meta.url), "utf8")) as { cases: Case[] }).cases;
  const report: (Case & { pass: boolean; note: string })[] = [];
  /** A case may give back one line for the report. */
  const kase = (id: string, f: () => Promise<string | void>) => {
    const c = cases.find((x) => x.id === id);
    if (!c) throw new Error(`${id} isn't in evals/cases/${name}/cases.yaml`);
    it(`${id}${c.safety ? " [safety]" : ""} ${c.what}`, async () => {
      const row = { ...c, pass: false, note: "" };
      report.push(row);
      row.note = (await f()) ?? "";
      row.pass = true;
    }, 180_000);
  };
  const complete = () => it("covers every listed case", () => expect(report.map((r) => r.id).sort()).toEqual(cases.map((c) => c.id).sort()));
  afterAll(() => {
    if (!process.env.SUITE_REPORT) return;
    const dir = new URL("../../evals/reports/", import.meta.url);
    mkdirSync(dir, { recursive: true });
    writeFileSync(new URL(`${name}${process.env.ADAPTER ? `.${process.env.ADAPTER}` : ""}.md`, dir), `# The \`${name}\` suite${process.env.ADAPTER ? ` on ${process.env.ADAPTER}` : ""}\n\nEvidence: **scripted answers, simulated people; no provider was called and nobody was messaged.** ${report.filter((r) => r.pass).length} of ${cases.length} cases pass, ${cases.filter((c) => c.safety).length} of them safety cases.\n\n| Case | Safety | Result | What | Note |\n| --- | --- | --- | --- | --- |\n${report.map((r) => `| ${r.id} | ${r.safety ? "yes" : ""} | ${r.pass ? "pass" : "FAIL"} | ${r.what} | ${r.note} |`).join("\n")}\n`);
  });
  return { cases, kase, complete };
}
