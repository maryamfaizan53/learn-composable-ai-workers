// "Why did it do that?" and "why did it stay quiet?", from the traces alone. It names what decided, by which rule or
// model, and the cost; the words of an email or an alert are in the records, not here.
import type { TraceLine } from "../contracts/observability.ts";
import { local } from "../triggers/schedule.ts";

const usd = (n: number) => `$${n.toFixed(n && n < 0.01 ? 5 : 2)}`;
const WOKE: Record<string, string> = { schedule: "its schedule", event: "an event", reply: "a reply", partner: "a partner's message", approval: "an approval", restart: "a restart", request: "a person's message" };
const SAID: Record<string, string> = { "notify-now": "told the owner at once", brief: "kept it for the morning brief, so it stayed quiet", never: "had nothing to tell her, so it stayed quiet", waiting: "put it aside to wait", quarantined: "held it back as suspicious", skipped: "left it, so it stayed quiet" };

export function explainRun(l: TraceLine, timeZone = "Asia/Karachi"): string {
  const root = l.trace.spans.find((s) => s.parent_span_id === null)!, a = root.attributes;
  const kids = l.trace.spans.filter((s) => s !== root), of = (op: string) => kids.filter((s) => s.attributes["gen_ai.operation.name"] === op);
  const models = of("chat"), tools = of("execute_tool"), counts = new Map<string, number>();
  for (const t of tools) counts.set(t.attributes["gen_ai.tool.name"]!, (counts.get(t.attributes["gen_ai.tool.name"]!) ?? 0) + 1);
  const failed = l.trace.spans.filter((s) => s.status === "error");
  const said = a["bricks.outcome"] === "duplicates" ? "saw that it had this already and did nothing more" : SAID[a["bricks.interruption"] ?? ""];
  return [
    `${local(Date.parse(l.started), timeZone).hhmm}  Woken by ${WOKE[a["bricks.wake"]!]}${l.event ? ` (${l.event})` : ""} for ${l.duty ?? "the worker"}.`,
    `It read ${tools.length ? [...counts].map(([t, n]) => (n > 1 ? `${t} x${n}` : t)).join(", ") : "no source"} and asked ${models.length ? `a model ${models.length} time(s): ${[...new Set(models.map((m) => m.attributes["gen_ai.request.model"]))].join(", ")}` : "no model"}.`,
    said ? `It ${said}${a["bricks.event_class"] ? `: ${a["bricks.event_class"]}` : ""}${a["bricks.decided_by"] ? `, decided by ${a["bricks.decided_by"]}` : ""}.` : "",
    failed.length ? `Trouble: ${[...new Set(failed.map((s) => `${s.name}: ${s.attributes["error.type"]}`))].join("; ")}.` : "",
    a["bricks.result.status"] && a["bricks.result.status"] !== "completed" && a["bricks.result.status"] !== "quiet" ? `Its result: ${a["bricks.result.status"]} (${a["bricks.result.code"] ?? "no code"}).` : "",
    `Ended as "${a["bricks.outcome"] ?? (root.status === "error" ? "an error" : "done")}" after ${Math.round(root.duration_ms)} ms, ${usd(a["bricks.cost_usd"] ?? 0)}.`,
  ].filter(Boolean).join(" ");
}

export function explainCase(lines: TraceLine[], caseId: string): string {
  const mine = lines.filter((l) => l.case_id === caseId);
  if (!mine.length) return `No trace is kept for ${caseId}. That says nothing about the case: look in the records.`;
  return [`${caseId}: ${mine.length} run(s), ${usd(mine.reduce((n, l) => n + (l.trace.spans.find((s) => s.parent_span_id === null)!.attributes["bricks.cost_usd"] ?? 0), 0))}`, ...mine.map((l) => explainRun(l))].join("\n");
}
