// What the stop suite takes for granted: the names, and that nothing under src/runtime/ knows the switch.
import { readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { authorize } from "../../src/contracts/authorize.ts";
import { workerEnvelope } from "../../src/contracts/tenant-envelope.ts";
import { JOB } from "../../src/role/job.ts";
import { CLOSE_WORKER, MAIN_WORKER } from "../../src/stop/name.ts";

it("knows both workers by the names in their manifests", () => {
  expect(MAIN_WORKER).toBe(JOB.manifest.worker);
  expect(readdirSync(new URL("../../manifests/", import.meta.url)).some((f) => f.startsWith(`${CLOSE_WORKER}@`))).toBe(true);
});
it("takes facts that say nothing about the switch as a stop", () => {
  const facts = { envelope: workerEnvelope({ orgId: "sunrise-bakery", dutyId: "watch-bills" }), job: JOB, worker: "on" } as never;
  expect(authorize({ name: "bank_transactions" }, facts)).toMatchObject({ decision: "deny", rule: "stop-switch" });
});
it("is nothing a runtime knows about", () => {
  const files = (readdirSync(new URL("../../src/runtime/", import.meta.url), { recursive: true }) as string[]).filter((f) => f.endsWith(".ts"));
  expect(files.length).toBeGreaterThan(3);
  for (const f of files) expect(readFileSync(new URL(`../../src/runtime/${f}`, import.meta.url), "utf8")).not.toMatch(/stop\/|held_wakes|stop_moves/);
});
