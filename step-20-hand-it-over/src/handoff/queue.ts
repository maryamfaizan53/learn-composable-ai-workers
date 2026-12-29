// The only place that puts anything on a handoff queue (scripts/check-architecture.sh).
import type { Message } from "../contracts/handoff.ts";
import type { Queues } from "./deps.ts";

export async function enqueue(queues: Queues, to: string, m: Message): Promise<void> {
  const q = queues[to];
  if (!q) throw new Error(`this deployment has no queue for ${to}`);
  await q.send(m);
}
