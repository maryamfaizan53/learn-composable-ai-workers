// Scores each canary's last runs and applies the stop rule.   npm run online -- --since 2027-03-04T00:00:00+05:00 [--roll-back]
//   Reads Cloudflare's logs as a named operator, which is written into that company's audit log first, and its records as that company.
//   --roll-back takes the company's line out of the manifest and builds it again. A person reads the diff and deploys.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { parse } from "yaml";
import { createAuditLog } from "../../src/audit/audit.ts";
import { RoleManifest } from "../../src/contracts/role-manifest.ts";
import { POLICY } from "../../src/observability/policy.ts";
import { readTraces } from "../../src/observability/read.ts";
import { cloudflareTraceStore } from "../../src/observability/store.ts";
import { neonTenantDb } from "../../src/records/db/neon.ts";
import { createNeonDoorLog } from "../../src/records/dsor/log.ts";
import { moveLine } from "../../src/runtime/moves.ts";
import { RUNS } from "../../scripts/build-role.ts";
import { loadPolicy, online } from "./online.ts";

const arg = (f: string) => (process.argv.includes(f) ? process.argv[process.argv.indexOf(f) + 1] : undefined);
const file = new URL(`../../manifests/${RUNS}.yaml`, import.meta.url), text = readFileSync(file, "utf8"), manifest = RoleManifest.parse(parse(text));
const moved = Object.keys(manifest.companies), canaries = [...new Set([...moved, ...loadPolicy().watched])], since = Date.parse(arg("--since") ?? "");
if (!canaries.length) console.log("no company is moved or watched, so there is nothing to score");
else {
  const { DATABASE_URL, CLOUDFLARE_ACCOUNT_ID: accountId, OBSERVABILITY_READ_TOKEN: readToken } = process.env;
  if (!since || !DATABASE_URL || !accountId || !readToken) throw new Error("this needs --since, DATABASE_URL, CLOUDFLARE_ACCOUNT_ID and OBSERVABILITY_READ_TOKEN");
  const db = neonTenantDb(DATABASE_URL), store = cloudflareTraceStore({ accountId, readToken }), now = Date.now(), nobody = { roleOf: async () => undefined };
  const calibrated = existsSync(new URL("../judge/calibration.json", import.meta.url));
  let next = text;
  for (const org of canaries) {
    const lines = await readTraces({ store, policy: POLICY, authority: nobody, audit: createAuditLog(db, nobody), now: () => now }, { kind: "operator", id: POLICY.readers.operators[0]!, companyId: org, why: "online evals of a canary" }, { from: since, to: now });
    const v = online({ org, manifest, policy: loadPolicy(), lines, door: await createNeonDoorLog(db).lines(org), since, now, calibrated });
    console.log(`${org} on ${v.adapter}: ${v.scored.length} of ${v.runs} runs scored, ${v.scored.filter((s) => s.failed.length).length} failed. Judge: ${v.judge}`);
    if (v.stop) {
      console.log(`STOP  ${v.stop}`);
      process.exitCode = 1;
      if (moved.includes(org)) next = moveLine(next, org, null);
      else console.log(`      Stop its worker now, on its /stop page (handover/RUNBOOK.md)`);
    }
  }
  if (next !== text && process.argv.includes("--roll-back")) {
    writeFileSync(file, next);
    execFileSync("npm", ["run", "-s", "role:build"], { stdio: "inherit" });
    console.log("the line is out of the manifest. Read the diff, then deploy: npm run deploy");
  }
}
