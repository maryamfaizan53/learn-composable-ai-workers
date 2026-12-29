// A made-up mock of eight questions, and results worked out by hand. No real mock question or answer is here.
//   node --experimental-strip-types --test work/score.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { gate, readKey, readSitting, report, score, tooSoon, type Score } from "./score.ts";

const KEY = [["1", "B", 1, "1.1"], ["2", "A", 1, "1.2"], ["3", "D", 1, "1.3"], ["4", "C", 1, "1.4"], ["5", "A, C", 2, "2.1"], ["6", "B", 2, "2.2"], ["7", "D", 2, "2.3"], ["8", "A", 2, "2.4"]]
  .map(([n, a, d, o]) => `**${n}. ${a}.** Made up. *PCSF-P Domain ${d}, Made up (${o} Made up). Re-read:* nothing`).join("\n\n");
const SITTINGS = "# My mock sittings\n\n## Mock A\n\nStarted: 2026-01-01T10:00:00Z\nFinished: 2026-01-01T11:30:00Z\n\n1. B\n2. A\n3. D\n4. C\n5. C, A\n6. C\n7. d\n8.\n\n## Mock B\n\nStarted: 2026-01-02T10:00:00Z\n\n1. A\n";

test("by hand: 4 of 4 in domain 1, 2 of 4 in domain 2, 6 of 8 in all, with 6 wrong and 8 left blank", () => {
  const s = score(readKey(KEY), readSitting(SITTINGS, "A"));
  assert.deepEqual([s.right, s.of, s.percent], [6, 8, 75]);
  assert.deepEqual(s.domains, [{ domain: 1, right: 4, of: 4, percent: 100 }, { domain: 2, right: 2, of: 4, percent: 50 }]);
  assert.deepEqual(s.missed, [{ n: 6, domain: 2, objective: "2.2", blank: false }, { n: 8, domain: 2, objective: "2.4", blank: true }]);
  assert.equal(gate("A", s).holds, true); // 75 is enough for A
  assert.equal(gate("B", s).why.length, 2); // under 80, and domain 2 under 70
  assert.match(report("A", s), /Missed: 6 \(2\.2\), 8 blank \(2\.4\)\nThe gate for Mock A holds/);
});
test("the gate at its edges, on 70 questions", () => {
  const at = (right: number, domain = 100): Score => ({ right, of: 70, percent: (100 * right) / 70, domains: [{ domain: 1, right: 0, of: 0, percent: domain }], missed: [] });
  assert.deepEqual([52, 53].map((n) => gate("A", at(n)).holds), [false, true]);
  assert.deepEqual([55, 56].map((n) => gate("B", at(n)).holds), [false, true]);
  assert.deepEqual([69.9, 70].map((d) => gate("B", at(60, d)).holds), [false, true]);
});
test("Mock B waits two days", () => {
  const a = readSitting(SITTINGS, "A"), b = readSitting(SITTINGS, "B");
  assert.match(tooSoon(a, b)!, /less than two days/);
  assert.equal(tooSoon(a, { ...b, started: "2026-01-03T11:30:00Z" }), null);
  assert.match(tooSoon({ ...a, finished: null }, b)!, /by hand/);
});
test("what it can't read, it says", () => {
  assert.throws(() => readSitting("# nothing", "A"), /no section/);
  assert.throws(() => readSitting("## Mock A\n1. A\n1. B\n", "A"), /twice/);
  assert.throws(() => score(readKey(KEY), readSitting("## Mock A\n9. A\n", "A")), /no question 9/);
  assert.throws(() => readKey("**1. A.** no tag here"), /can't read/);
});
