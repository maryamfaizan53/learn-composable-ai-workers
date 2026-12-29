// Step 9: the computer contract. What a company's file may say, what stops the worker as it starts, and what the machine
// itself refuses whoever asks.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { computerFileOf, loadComputerFiles } from "../../src/computer/company-file.ts";
import { computerMachine } from "../../src/computer/machine.ts";
import { COMPUTER_RULES } from "../../src/computer/rules.ts";
import { DUTY } from "../../src/computer/engine.ts";
import { JOB } from "../../src/role/job.ts";
import { memoryStorage, standInBox } from "./stand-in.ts";

const SB = "sunrise-bakery", CS = "crescent-sweets", FEB = "2027-02";
const text = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const file = (org = SB, change: (d: any, f: any) => void = () => {}) => { const f = parse(text(`computer/${org}.yaml`)); change(f.duties[DUTY], f); return f; };

describe("a company's computer file", () => {
  it("is refused as the worker starts, with a reason", () => {
    const bad: [string, (d: any, f: any) => void, RegExp][] = [
      ["no company", (_, f) => { delete f.company; }, /company/],
      ["a host with a scheme", (d) => { d.hosts = ["https://api.example.com"]; }, /exact host name/],
      ["a host with a path", (d) => { d.hosts = ["api.example.com/v1"]; }, /exact host name/],
      ["any host at all, today", (d) => { d.hosts = ["api.example.com"]; }, /no guarded way out/],
      ["a job that isn't in the Role Contract", (d) => { d.jobs.push("send-everything"); }, /isn't an approved script in the Role Contract/],
      ["code the model writes", (d) => { d.model_may_write_code = true; }, /model_may_write_code/],
      ["a duty that may run no job", (d, f) => { f.duties["watch-bills"] = d; }, /may not run a job/],
      ["an image that can change", (d) => { d.image.base = "node:24-trixie-slim"; }, /pinned by its digest/],
      ["an idle wait past my rule", (d) => { d.idle_minutes = COMPUTER_RULES.idle_minutes + 1; }, /past the limit/],
      ["time that could cost more than the money limit", (d) => { d.limits.usd = 0.001; }, /could cost more/],
      ["a file outside the folder", (d) => { d.files_in.push("in/../../etc/passwd"); }, /a file under/],
      ["an output among the inputs", (d) => { d.files_in.push("out/x.csv"); }, /isn't an input/],
      ["a key", (d) => { d.api_key = "x"; }, /api_key/],
    ];
    for (const [why, change, says] of bad) expect(() => loadComputerFiles([file(SB, change)]), why).toThrow(says);
    expect(loadComputerFiles([file(), file(CS)]).size).toBe(2);
  });
  it("names the image the Dockerfile builds on, and only scripts that exist", () => {
    for (const o of [SB, CS]) expect(text("computer/Dockerfile")).toContain(`FROM ${file(o).duties[DUTY].image.base}\n`);
    for (const j of JOB.contract.jobs) expect(text(`computer/jobs/${j.name}.ts`).length).toBeGreaterThan(0);
  });
  it("gives nothing to another duty or a company without a file", () => {
    for (const f of [computerFileOf(SB, "watch-bills"), computerFileOf("a-new-company", DUTY)]) expect(f).toMatchObject({ jobs: [], hosts: [], filesIn: [], filesOut: [] });
  });
});

describe("the machine keeps to its file", () => {
  const at = (org: string, duty: string) => { const clock = { t: Date.parse("2027-03-05T09:00:00+05:00") }, box = standInBox(clock); return { box, m: computerMachine({ box: box.box, storage: memoryStorage(), file: computerFileOf(org, duty), now: () => clock.t, readyMs: 2000 }) }; };
  const open = { runId: "r1", duty: DUTY, spendKey: "t" };
  it("starts for no other duty, and for no company without a file", async () => {
    await expect(at(SB, DUTY).m.open({ ...open, duty: "watch-bills" })).rejects.toThrow("no computer at this company");
    for (const x of [at(SB, "watch-bills"), at("a-new-company", DUTY)]) { await expect(x.m.open(open)).rejects.toThrow("no computer at this company"); expect(x.box.box.running).toBe(false); }
  });
  it("holds only the files its duty names, and runs only its scripts", async () => {
    const { m } = at(SB, DUTY);
    await m.open(open);
    await expect(m.put(FEB, "in/passwords.csv", new Uint8Array())).rejects.toThrow("isn't a file this duty's computer may hold");
    await expect(m.get(FEB, "out/notes.txt")).rejects.toThrow("isn't a file this duty's computer may hold");
    await expect(m.run(FEB, "something-else")).rejects.toThrow("isn't one of the approved scripts");
    await m.put(FEB, "in/supplier-12.pdf", new Uint8Array([1]));
    await m.stop("done");
  });
});
