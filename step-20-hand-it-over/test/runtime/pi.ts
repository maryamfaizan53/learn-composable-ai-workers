// The two conversations of the earlier steps on the Pi adapter, opened as their host opens them: the store first, then the work.
import { requestOf } from "../../src/runtime/request.ts";
import { limitsOf } from "../../src/runtime/limits.ts";
import { piDurable } from "../../src/runtime/pi-durable/index.ts";
import type { Storage, Wake } from "../../src/runtime/pi-durable/storage.ts";
import { ownerChat } from "../../src/channels/owner-chat.ts";
import { entryCount } from "../../src/channels/entry-count.ts";

type Hosted<T extends (o: any) => any> = Omit<Parameters<T>[0], "runtime" | "models"> & { models: any; storage: Storage; onWake?: (w: Wake) => void };
const LIMITS = { turns: 20, seconds: 60, usd: 1 };
async function hosted<R extends { agent: { session: string } & Record<string, any> }>(o: { storage: Storage; onWake?: (w: Wake) => void }, make: (runtime: ReturnType<typeof piDurable>) => R) {
  const runtime = piDurable({ session: { storage: o.storage, ...(o.onWake ? { onWake: o.onWake } : {}) } }), w = make(runtime);
  const at = await runtime.host.open(w.agent as never, limitsOf(LIMITS));
  return { ...w, runtime, harness: at.harness, resume: () => at.harness.resume(), close: () => runtime.host.close() };
}
export const openUdhaarWorker = (o: Hosted<typeof ownerChat>) => hosted(o, (runtime) => ownerChat({ ...o, runtime }));
export async function openWorker(o: Hosted<typeof entryCount>) {
  const w = await hosted(o, (runtime) => entryCount({ ...o, runtime }));
  return { ...w, waitFor: (id: string) => w.ask("", id) };
}
export { requestOf };
