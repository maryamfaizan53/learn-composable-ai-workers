// Step 13: one Durable Object per company holds its browser: the session's record, and the alarm that ends a wait for a
// person. It holds no cookie and no page; those live in the session, and end with it.
import { DurableObject } from "cloudflare:workers";
import type { BrowserBinding } from "agents/browser";
import { neonTenantDb } from "../records/db/neon.ts";
import type { Receipt } from "../records/dsor/policy/sandbox.ts";
import { liveBrowser } from "./company-file.ts";
import type { BrowserEngine } from "./engine.ts";
import { browserSessions } from "./session.ts";
import type { BrowserRun } from "./store.ts";
import { engineFor, type BrowserEnv } from "./wire.ts";
import { traced, type TraceEnv } from "../observability/wire.ts";
import type { Tracer } from "../observability/tracer.ts";
import { DUTY } from "./engine.ts";

export class BrowserRunner extends DurableObject<BrowserEnv & { DATABASE_URL: string; BROWSER?: BrowserBinding }> {
  /** Runs one piece of work for this object's own company, then sets the alarm for the next wait that ends. */
  async #with<T>(company: string, f: (e: BrowserEngine) => Promise<T>, trace?: Tracer): Promise<T> {
    const mine = await this.ctx.storage.get<string>("company");
    if (mine && mine !== company) throw new Error("this browser belongs to another company");
    if (!mine) await this.ctx.storage.put("company", company);
    if (!this.env.BROWSER) throw new Error("no browser is connected");
    const db = neonTenantDb(this.env.DATABASE_URL);
    try {
      const { engine, close } = await engineFor(this.env, db, company, browserSessions(this.env.BROWSER, this.ctx.storage, liveBrowser(this.env, company, DUTY)), trace);
      try {
        return await f(engine);
      } finally {
        const next = await engine.nextWait().catch(() => Date.now() + 60_000);
        if (next) await this.ctx.storage.setAlarm(Math.max(next, Date.now() + 1000));
        await close();
      }
    } finally {
      await db.end();
    }
  }
  fetchStatement(company: string, portal: string, key: string): Promise<BrowserRun> { return traced(this.env as unknown as TraceEnv, { org: company, wake: key.startsWith("scheduled:") ? "schedule" : "event", dutyId: DUTY, eventId: `${portal}/${key}` }, (t) => this.#with(company, (e) => e.fetchStatement(portal, key), t), (r) => ({ "bricks.outcome": r.status })); }
  submitAdvice(company: string, a: { action_key: string; params: Record<string, unknown> }): Promise<{ receipt: Receipt } | { refused: string }> { return traced(this.env as unknown as TraceEnv, { org: company, wake: "approval", dutyId: DUTY, eventId: a.action_key }, (t) => this.#with(company, (e) => e.submitAdvice(a), t), (r) => ({ "bricks.outcome": "receipt" in r ? "submitted" : "refused", "bricks.acted": true })); }
  adviceReceipt(company: string, key: string): Promise<Receipt | undefined> { return this.#with(company, (e) => e.adviceReceipt(key)); }
  run(company: string, id: string): Promise<BrowserRun | undefined> { return this.#with(company, (e) => e.store.get(id)); }
  takeOver(company: string, id: string, person: string): Promise<string | undefined> { return this.#with(company, (e) => e.takeOver(id, person)); }
  handBack(company: string, id: string, person: string): Promise<BrowserRun | undefined> { return traced(this.env as unknown as TraceEnv, { org: company, wake: "reply", dutyId: DUTY, eventId: `${id}/hand-back` }, (t) => this.#with(company, (e) => e.handBack(id, person), t), (r) => (r ? { "bricks.outcome": r.status } : "nothing")); }
  wake(company: string): Promise<{ stopped: number; resumed: number }> { return traced(this.env as unknown as TraceEnv, { org: company, wake: "restart", dutyId: DUTY }, (t) => this.#with(company, (e) => e.wake(), t), (r) => (r.stopped + r.resumed ? { "bricks.outcome": `stopped ${r.stopped}, resumed ${r.resumed}` } : "nothing")); }
  async alarm(): Promise<void> {
    const company = await this.ctx.storage.get<string>("company");
    if (company) await this.wake(company);
  }
}
