// The three schemas of step 4, the files the worker starts with, and the promise that people's roles did not change.
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { z } from "zod";
import { parse } from "yaml";
import { ROLE_CONTRACT } from "../../src/auth/roles.ts";
import { checkManifest, RoleManifest } from "../../src/contracts/role-manifest.ts";
import { RoleContract } from "../../src/contracts/role-contract.ts";
import { personEnvelope, TenantEnvelope, workerEnvelope } from "../../src/contracts/tenant-envelope.ts";
import { JOB, loadJob } from "../../src/role/job.ts";
import { CONTRACT_DATA, DUTIES_DATA, MANIFEST_DATA } from "../../src/role/role.generated.ts";

const yaml = (f: string) => parse(readFileSync(new URL(`../../manifests/${f}`, import.meta.url), "utf8"));
const edit = <T>(x: T, f: (y: any) => void): T => { const y = structuredClone(x); f(y); return y; };

test("the three schemas, as JSON Schema: a change here is a new version", () => {
  expect({ envelope: z.toJSONSchema(TenantEnvelope), contract: z.toJSONSchema(RoleContract), manifest: z.toJSONSchema(RoleManifest, { io: "input" }) }).toMatchSnapshot();
});
test("the generated file is what the signed files say", () => {
  expect(CONTRACT_DATA).toEqual(yaml("contracts/ledger-desk-worker@1.5.0.yaml"));
  expect(MANIFEST_DATA).toEqual(yaml("ledger-desk-worker@1.10.0.yaml"));
  expect(DUTIES_DATA).toEqual(yaml("../duties/ledger-desk-duties@1.4.0.yaml"));
});
test("a manifest that asks for more than its contract stops the worker at startup", () => {
  expect(checkManifest(JOB.manifest, [JOB.contract], DUTIES_DATA as never)).toEqual([]);
  expect(() => loadJob(CONTRACT_DATA, MANIFEST_DATA, edit(DUTIES_DATA, (m) => m.duties[0].may.push("pay")))).toThrow(/morning-brief asks for pay/);
  expect(() => loadJob(CONTRACT_DATA, MANIFEST_DATA, edit(DUTIES_DATA, (m) => m.duties[0].processes.push("udhaar-close")))).toThrow(/doesn't let a duty start/);
  expect(() => loadJob(CONTRACT_DATA, edit(MANIFEST_DATA, (m) => { m.contract.version = "9.0.0"; }), DUTIES_DATA)).toThrow(/no contract/);
});
test("a contract can't let an outside action pass without a person, or a process have more than the worker", () => {
  const wrong = (f: (c: any) => void) => RoleContract.safeParse(edit(CONTRACT_DATA, f)).error?.issues.map((i) => i.message).join("; ") ?? "accepted";
  expect(wrong((c) => { c.may.find((m: any) => m.name === "send-supplier-reply").approved_by = []; })).toMatch(/a person approves it/);
  expect(wrong((c) => c.processes[0].may.push("pay"))).toMatch(/never has more/);
  expect(wrong((c) => c.never.push({ name: "mail_search", says: "not this" }))).toMatch(/also allowed/);
  expect(wrong((c) => { c.version = "1.0.1"; })).toMatch(/last change/);
});
test("an envelope is a person or the worker, and a duty is never a person", () => {
  expect(workerEnvelope({ orgId: "sunrise-bakery", dutyId: "watch-bills" })).toMatchObject({ userId: null, service: "worker:sunrise-bakery" });
  const p = personEnvelope({ orgId: "sunrise-bakery", userId: "u-nadia" });
  expect(TenantEnvelope.safeParse({ ...p, dutyId: "watch-bills" }).success).toBe(false);
  expect(TenantEnvelope.safeParse({ ...p, service: "worker:sunrise-bakery" }).success).toBe(false);
  expect(TenantEnvelope.safeParse({ ...workerEnvelope({ orgId: "sunrise-bakery" }), orgId: "crescent-sweets" }).success).toBe(false);
  expect(TenantEnvelope.safeParse({ ...p, note: "x" }).success).toBe(false);
});
test("a company that signed up has an id from Better Auth, with capital letters", () => {
  const orgId = "xK3vQ9mZ2LpT7aBcD1eFgH5iJkLmN0oP";
  expect(personEnvelope({ orgId, userId: "u-1" }).orgId).toBe(orgId);
  expect(workerEnvelope({ orgId, dutyId: "watch-bills" }).service).toBe(`worker:${orgId}`);
  for (const bad of ["", "a b", "../x", "a:b"]) expect(() => personEnvelope({ orgId: bad, userId: "u-1" })).toThrow();
});
test("who may do what among people is my table of Part II, word for word", () => {
  const O = ["owner"];
  expect(ROLE_CONTRACT).toEqual({
    propose_udhaar: O, confirm_udhaar: O, udhaar_balances: ["owner", "staff", "system"], udhaar_pending: O, daily_list: ["owner", "staff", "system"], read_audit: O, udhaar_history: O,
    export_books: ["owner", "system"], start_close: ["owner", "system"], approve_close: O, get_job_status: O, link_whatsapp: O, import_opening_balances: O, set_shop_rules: O, approve_shop_rules: O,
    show_shop_rules: O, set_connect_rules: O, connect_quickbooks: O, send_feedback: ["owner", "staff"],
  });
});
