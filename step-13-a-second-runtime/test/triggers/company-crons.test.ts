// Choice 8.3: each company has its own Cron. What fires for one never wakes the other.
import { describe, expect, it } from "vitest";
import config from "../../cloudflare.config.ts";
import { companyClocks, companyOfCron, WATCH } from "../../src/wake/crons.ts";

const TWO = '[{"tenant":"sunrise-bakery","timeZone":"Asia/Karachi","cron":"*/15 * * * *"},{"tenant":"crescent-sweets","timeZone":"Asia/Karachi","cron":"2-59/15 * * * *"}]';
type Made = { worker: { triggers?: { schedule?: string }[]; env: Record<string, { text?: string; value?: string } | undefined> } };
const made = async (mode: string) => (typeof config === "function" ? await (config as (c: { mode: string }) => unknown)({ mode }) : config) as Made;

describe("a Cron for each company", () => {
  it("names one company, and the watch's and the nightly ones name none", () => {
    expect([companyOfCron(TWO, "*/15 * * * *"), companyOfCron(TWO, "2-59/15 * * * *")]).toEqual(["sunrise-bakery", "crescent-sweets"]);
    expect([companyOfCron(TWO, WATCH), companyOfCron(TWO, "0 3 * * *"), companyOfCron(undefined, "*/15 * * * *")]).toEqual([undefined, undefined, undefined]);
  });
  it("serves nobody when two companies share a Cron, a company is listed twice, or one takes the watch's minute", () => {
    for (const bad of [TWO.replace("2-59/15", "*/15"), TWO.replace("crescent-sweets", "sunrise-bakery"), TWO.replace("2-59/15", "1-59/15"), TWO.replace(',"cron":"2-59/15 * * * *"', "")]) expect(companyClocks(bad)).toEqual([]);
  });
  it.each(["free", "development"])("the %s config starts exactly the Crons of the companies it serves", async (mode) => {
    const { worker } = await made(mode), text = JSON.stringify(worker.env.TENANT_CLOCKS), crons = JSON.stringify(worker.triggers);
    const clocks = companyClocks((worker.env.TENANT_CLOCKS as { text?: string; value?: string }).text ?? (worker.env.TENANT_CLOCKS as { value?: string }).value ?? JSON.parse(text));
    expect(clocks.length).toBe(mode === "free" ? 1 : 2);
    for (const c of clocks) expect(crons).toContain(JSON.stringify(c.cron));
    expect(crons.match(/\/15 \* \* \* \*/g)).toHaveLength(clocks.length + 1); // and the watch
  });
});
