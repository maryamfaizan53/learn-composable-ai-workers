// Step 14: one Durable Object per company holds its computer: the container itself, and the alarm that stops an idle one.
import { DurableObject } from "cloudflare:workers";
import { neonTenantDb } from "../records/db/neon.ts";
import type { ComputerEngine } from "./engine.ts";
import type { Box } from "./machine-options.ts";
import type { ComputerRun } from "./store.ts";
import { engineFor, type ComputerEnv } from "./wire.ts";
import { traced, type TraceEnv } from "../observability/wire.ts";
import { DUTY } from "./engine.ts";

export class WorkerComputer extends DurableObject<ComputerEnv & { DATABASE_URL: string }> {
  async #with<T>(company: string, f: (e: ComputerEngine) => Promise<T>): Promise<T> {
    const mine = await this.ctx.storage.get<string>("company");
    if (mine && mine !== company) throw new Error("this computer belongs to another company");
    if (!mine) await this.ctx.storage.put("company", company);
    if (!this.ctx.container) throw new Error("no computer is connected");
    const db = neonTenantDb(this.env.DATABASE_URL);
    try {
      const { engine, idleAt, close } = await engineFor(this.env, db, company, this.ctx.container as unknown as Box, this.ctx.storage);
      try {
        // Before anything else: if this object dies now, its alarm still stops the machine.
        await this.ctx.storage.setAlarm(Date.now() + 16 * 60_000);
        return await f(engine);
      } finally {
        const at = await idleAt();
        if (at) await this.ctx.storage.setAlarm(Math.max(at, Date.now() + 1000));
        else await this.ctx.storage.deleteAlarm();
        await close();
      }
    } finally {
      await db.end();
    }
  }
  prepareClose(company: string, month: string): Promise<ComputerRun | undefined> { return traced(this.env as unknown as TraceEnv, { org: company, wake: "schedule", dutyId: DUTY, eventId: `close/${month}` }, () => this.#with(company, (e) => e.prepareClose(month)), (r) => ({ "bricks.outcome": r?.status ?? "nothing to do", "bricks.acted": r?.status === "done" })); }
  wake(company: string): Promise<{ idleStopped: boolean; purged: number }> { return traced(this.env as unknown as TraceEnv, { org: company, wake: "restart", dutyId: DUTY }, () => this.#with(company, (e) => e.wake()), (r) => (r.idleStopped || r.purged ? { "bricks.outcome": `${r.idleStopped ? "stopped the idle machine" : "still running"}, purged ${r.purged}` } : "nothing")); }
  async alarm(): Promise<void> {
    const company = await this.ctx.storage.get<string>("company");
    if (company) await this.wake(company);
  }
}
