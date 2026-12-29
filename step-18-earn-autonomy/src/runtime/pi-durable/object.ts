// One Durable Object for each company, where its runs sleep on Pi. While they sleep it holds nothing but an alarm.
import { DurableObject } from "cloudflare:workers";
import type { WakeCondition, WakeEvent } from "../../contracts/runtime-port.ts";
import { openHold } from "./hold.ts";
import { objectStorage } from "./object-storage.ts";
import type { Wake } from "./loop.ts";

export class RunHold extends DurableObject {
  #hold?: ReturnType<typeof openHold>;
  #open() {
    return (this.#hold ??= (async () => openHold({ storage: await objectStorage(this.ctx.storage), onWake: (w) => void this.#arm(w).catch(() => this.ctx.abort("Alarm write failed")) }))());
  }
  /** The company is in the object's name, and in every run's. */
  async #mine(company: string) {
    const mine = await this.ctx.storage.get<string>("company");
    if (mine && mine !== company) throw new Error("these runs belong to another company");
    if (!mine) await this.ctx.storage.put("company", company);
    return this.#open();
  }
  async #arm(w: Wake) {
    const at = w.active ? Date.now() + 60_000 : w.at;
    if (at === undefined) await this.ctx.storage.deleteAlarm();
    else await this.ctx.storage.setAlarm(Math.max(at, Date.now() + 1000));
  }
  async park(company: string, runId: string, until: WakeCondition) { await (await this.#mine(company)).park(runId, until); }
  async wake(company: string, runId: string, by: Pick<WakeEvent, "id" | "kind">) { return (await this.#mine(company)).wake(runId, by); }
  async drop(company: string, runId: string) { return (await this.#mine(company)).drop(runId); }
  override async alarm() {
    const h = await this.#open();
    h.alarm();
    await this.#arm(h.next());
  }
}
