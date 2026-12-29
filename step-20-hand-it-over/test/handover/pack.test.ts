// Step 20: the evidence pack is the same twice, holds no secret, and its links are checked; the price page is what its numbers give.
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { pack, packHash, ROOT, write } from "../../scripts/build-evidence-pack.ts";
import { branchMonth, loadPrice, page } from "../../scripts/price.ts";

const list = (d: string) => (readdirSync(d, { recursive: true, withFileTypes: true })).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name));
const links = (dir: string) => spawnSync("bash", [join(ROOT, "scripts/check-evidence-links.sh"), dir], { encoding: "utf8" });

describe("the evidence pack", () => {
  it("is the same twice, and says what is missing", () => {
    const [a, b] = [pack(), pack()];
    expect(packHash(a)).toBe(packHash(b)); expect([...a]).toEqual([...b]);
    expect([...a.keys()]).toEqual(expect.arrayContaining(["evals/stop.pi-durable.md", "evals/stop.claude-managed-agents.md", "evals/floors.yaml", "evals/seeded-faults.md", "architecture.txt", "versions.md", "manifests.md", "README.md"]));
    expect(a.get("architecture.txt")).toContain("exit 0"); expect(a.get("README.md")).toContain("Not here yet"); expect(a.get("evals/calibration.md") !== undefined || a.get("README.md")!.includes("calibration.md")).toBe(true);
  }, 60_000);
  it("leaves no old file behind when it is written again", () => {
    const at = mkdtempSync(join(tmpdir(), "pack-")); write(at, new Map([["old.md", "x"], ["a/b.md", "y"]])); write(at, new Map([["a/b.md", "z"]]));
    expect(list(at).map((f) => readFileSync(f, "utf8"))).toEqual(["z"]);
  });
  it("holds nothing in handover/ that looks like a key, a connection string or a phone number", () => {
    for (const f of list(join(ROOT, "handover"))) expect(readFileSync(f, "utf8"), f).not.toMatch(/PRIVATE KEY|postgres(ql)?:\/\/[^\s"']+:[^\s"']+@|\bsk-[A-Za-z0-9_-]{16,}|\+92\d{10}\b/);
  });
  it("fails on a link that leads nowhere, and on a heading that isn't there", () => {
    const at = mkdtempSync(join(tmpdir(), "links-")); cpSync(join(ROOT, "handover/drills"), at, { recursive: true });
    writeFileSync(join(at, "good.md"), "# One place\n[a](incident.md) [b](#one-place) [c](https://example.com)\n"); expect(links(at).status).toBe(0);
    writeFileSync(join(at, "bad.md"), "[a](evidence/nothing.md)\n"); const r = links(at); expect(r.status).toBe(1); expect(r.stdout).toContain("nothing at evidence/nothing.md");
    writeFileSync(join(at, "bad.md"), "[a](good.md#another-place)\n"); expect(links(at).status).toBe(1);
  });
  it("claims no certificate in handover/", () => {
    for (const f of list(join(ROOT, "handover")).filter((f) => !f.includes("/evidence/"))) expect(readFileSync(f, "utf8"), f).not.toMatch(/(SOC 2|ISO 27001|ISO 42001|AI Act)[ -](compliant|certified)/i);
  });
});

describe("the price", () => {
  const i = loadPrice();
  it("is what its page says, and the page is the one that is committed", () => expect(page(i)).toBe(readFileSync(join(ROOT, "handover/PRICE.md"), "utf8")));
  it("falls by the price of the lost closes and the hours to do them again, and never by the model alone", () => {
    const all = branchMonth(i, "pi-durable", { accepted: 1 }), low = branchMonth(i, "pi-durable", { accepted: 0.9 });
    expect(all.rework).toBe(0); expect(all.left - low.left).toBeCloseTo(0.1 * (15_000 * 0.98 + 6 * 500), 6);
    expect(low.perAccepted).toBeGreaterThan(all.perAccepted);
    for (const on of ["pi-durable", "claude-managed-agents"] as const) expect(branchMonth(i, on, { models: 2 }).left).toBeLessThan(branchMonth(i, on).left);
  });
  it("asks the price that the commerce file asks", () => expect(readFileSync(join(ROOT, "commerce/sunrise-bakery.yaml"), "utf8")).toContain(`price_pkr: ${i.price.accepted_close_pkr.value}`));
});
