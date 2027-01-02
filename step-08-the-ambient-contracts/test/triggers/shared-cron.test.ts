// Choice 8.3: one Cron wakes every company. What goes wrong for one never keeps another from its brief.
import { expect, it } from "vitest";
import config from "../../cloudflare.config.ts";
import { createNeonDutyStore } from "../../src/duties/store.ts";
import { TenantClock } from "../../src/wake/schedule.ts";
import { createNeonScheduleStore } from "../../src/wake/schedule-store.ts";
import { onTick } from "../../src/wake/tick.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { setUpDuties } from "../replay/run.ts";

const [SB, CS] = ["sunrise-bakery", "crescent-sweets"];
type Made = { worker: { triggers?: unknown; env: Record<string, unknown> } };
const made = async (mode: string) => (typeof config === "function" ? await (config as (c: { mode: string }) => unknown)({ mode }) : config) as Made;

it.each([["free", [SB]], ["development", [SB, CS]]])("the %s config has one quarter-hourly Cron for its companies, and the watch's", async (mode, companies) => {
  const { worker } = await made(mode), crons = JSON.stringify(worker.triggers), clocks = JSON.stringify(worker.env.TENANT_CLOCKS);
  expect(crons.match(/[^"]*\/15 \* \* \* \*/g)).toEqual(expect.arrayContaining(["*/15 * * * *", "1-59/15 * * * *"]));
  expect(crons.match(/\/15 \* \* \* \*/g)).toHaveLength(2);
  expect([SB, CS].filter((c) => clocks.includes(c))).toEqual(companies);
});

it("a company whose records can't be read is logged, the next one still gets its brief, and the first one gets its own at the next wake", async () => {
  const db = await pgliteTenantDb(), duties = createNeonDutyStore(db), runs = createNeonScheduleStore(db), ran: string[] = [], logged: Record<string, unknown>[] = [];
  await setUpDuties(duties);
  await setUpDuties(duties, { orgId: CS, userId: "u-crescent-owner", role: "owner" });
  let down = false;
  const tick = (hm: string) => onTick({
    tenants: [SB, CS].map((tenant) => TenantClock.parse({ tenant, timeZone: "Asia/Karachi" })), duties, now: Date.parse(`2027-03-03T${hm}:00+05:00`), log: (l) => logged.push(l), run: async (r) => { if (r.duty === "morning-brief") ran.push(r.tenant); },
    runs: { ...runs, lost: async (t, now) => { if (down && t === SB) throw new Error("the secret text of this error stays out of the log"); return runs.lost(t, now); } },
  });
  await tick("07:15"); // an ordinary wake, so both companies have one on record
  down = true;
  await tick("07:30");
  expect(ran).toEqual([CS]);
  expect(logged).toContainEqual({ at: "tick", tenant: SB, error: "Error" });
  expect(JSON.stringify(logged)).not.toContain("secret text");
  down = false;
  await tick("07:45");
  expect(ran).toEqual([CS, SB]);
});
