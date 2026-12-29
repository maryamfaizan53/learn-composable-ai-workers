// Step 18: writes team/weekly/<Monday>.md for one company from its records.
//   npm run weekly -- <company> <a date in that week>          the company's own database (.env); it only reads
import { mkdirSync, writeFileSync } from "node:fs";
import { weekOf } from "../src/autonomy/week.ts";
import { neonTenantDb } from "../src/records/db/neon.ts";

export function weekFrom(day: string): { from: string; to: string } {
  const t = new Date(`${day}T00:00:00+05:00`);
  if (Number.isNaN(t.getTime())) throw new Error("give a date as YYYY-MM-DD");
  const monday = t.getTime() - ((new Date(t.getTime() + 5 * 3_600_000).getUTCDay() + 6) % 7) * 86_400_000;
  return { from: new Date(monday).toISOString(), to: new Date(monday + 7 * 86_400_000).toISOString() };
}
export const fileOf = (company: string, w: { from: string }) => `${new Date(Date.parse(w.from) + 5 * 3_600_000).toISOString().slice(0, 10)}-${company}.md`;
if (process.argv[1]?.endsWith("weekly-report.ts")) {
  const [company, day] = process.argv.slice(2);
  if (!company || !day || !process.env.DATABASE_URL) { console.error("usage: npm run weekly -- <company> <YYYY-MM-DD>, with DATABASE_URL in .env"); process.exit(1); }
  const db = neonTenantDb(process.env.DATABASE_URL), w = weekFrom(day), dir = new URL("../team/weekly/", import.meta.url);
  try { mkdirSync(dir, { recursive: true }); writeFileSync(new URL(fileOf(company, w), dir), await weekOf({ db }, company, w)); console.log(`team/weekly/${fileOf(company, w)}`); } finally { await db.end(); }
}
