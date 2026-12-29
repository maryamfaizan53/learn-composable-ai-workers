// The dashboard: one company, on one plain page with no script.
import { POLICY, storeGaps } from "./policy.ts";
import type { Summary } from "./summary.ts";
import type { Alert } from "./watch.ts";

const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const ms = (n: number | null) => (n === null ? "none" : n < 1000 ? `${Math.round(n)} ms` : `${(n / 1000).toFixed(1)} s`);
const usd = (n: number) => `$${n.toFixed(4)}`;
const table = (head: string[], rows: unknown[][], none: string) => (rows.length ? `<table><tr>${head.map((h, i) => `<th${i ? ' class="n"' : ""}>${esc(h)}</th>`).join("")}</tr>${rows.map((r) => `<tr>${r.map((c, i) => `<td${i ? ' class="n"' : ""}>${esc(c)}</td>`).join("")}</tr>`).join("")}</table>` : `<p class="quiet">${esc(none)}</p>`);

export function dashboardPage(s: Summary, o: { company: string; days: number; alerts: (Alert & { at?: string })[]; label?: string }): string {
  const tile = (name: string, value: unknown) => `<div class="tile"><b>${esc(value)}</b><span>${esc(name)}</span></div>`;
  const gaps = storeGaps(POLICY);
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Traces: ${esc(o.company)}</title>
<style>:root{color-scheme:light dark}body{font:16px/1.5 system-ui,sans-serif;max-width:60rem;margin:2rem auto;padding:0 1rem}h1{font-size:1.5rem;margin:0}h2{font-size:1.1rem;margin:2rem 0 .5rem}.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(9rem,1fr));gap:.75rem;margin-top:1.5rem}.tile{border:1px solid #8886;border-radius:.5rem;padding:.75rem}.tile b{display:block;font-size:1.5rem;font-variant-numeric:tabular-nums}.tile span,.quiet{opacity:.75}table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:.35rem .5rem;border-bottom:1px solid #8884}.n{text-align:right;font-variant-numeric:tabular-nums}.alert{border-left:4px solid #c33;padding:.5rem .75rem;margin:.5rem 0}</style>
<h1>${esc(o.company)}</h1><p class="quiet">Runs of the last ${esc(o.days)} day(s)${o.label ? `. ${esc(o.label)}` : ""}</p>
<div class="tiles">${tile("runs", s.runs)}${tile("alerts sent to the owner", s.told)}${tile("held back, on purpose", s.heldBack)}${tile("event to decision, p50", ms(s.decisionMs.p50))}${tile("event to decision, p95", ms(s.decisionMs.p95))}${tile("model cost", usd(s.costUsd))}</div>
<h2>Service levels</h2>${table(["SLO", "Within", "Broken"], POLICY.slos.map((x) => [x.id, `${x.within_minutes} minutes`, o.alerts.filter((a) => a.slo === x.id).length]), "")}
${o.alerts.map((a) => `<p class="alert">${esc(a.at ?? "")} ${esc(a.text)}</p>`).join("")}
<h2>By duty</h2>${table(["Duty", "Runs", "Model cost"], s.duties.map((d) => [d.duty, d.runs, usd(d.costUsd)]), "No run.")}
<h2>What woke it</h2>${table(["Wake", "Runs"], Object.entries(s.wakes), "No run.")}
<h2>Errors and refusals</h2>${table(["Kind", "Count"], Object.entries(s.errors), "None.")}
${gaps.length ? `<h2>What the store can't do</h2>${gaps.map((g) => `<p class="quiet">${esc(g)}</p>`).join("")}` : ""}</html>`;
}
