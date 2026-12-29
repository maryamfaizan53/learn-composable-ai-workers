// The trace store behind one interface. Writing is one line per trace. Reading always names the company, and what comes
// back is checked again here: a line of another company, or one that isn't a whole trace, is left out.
import { TraceLine } from "../contracts/observability.ts";

export type TraceQuery = { org: string; from: number; to: number; caseId?: string; eventId?: string };
export interface TraceStore {
  write(line: TraceLine): void | Promise<void>;
  read(q: TraceQuery): Promise<TraceLine[]>;
}

const wanted = (q: TraceQuery) => (l: TraceLine) => l.org === q.org && Date.parse(l.started) >= q.from && Date.parse(l.started) <= q.to && (!q.caseId || l.case_id === q.caseId) && (!q.eventId || l.event === q.eventId);
const byTime = (a: TraceLine, b: TraceLine) => Date.parse(a.started) - Date.parse(b.started);

/** For tests and evals. */
export function memoryTraceStore(lines: TraceLine[] = []): TraceStore & { lines: TraceLine[] } {
  return { lines, write: (l) => void lines.push(structuredClone(l)), read: async (q) => lines.filter(wanted(q)).sort(byTime) };
}

export class TraceStoreError extends Error {
  override name = "TraceStoreError";
}

/**
 * Cloudflare Workers Logs: a line is written with console.log, and read through the telemetry query API with a token that
 * may only read Workers Observability. The clock of a trace is the worker's own; the store's time frame is real time, so
 * a trial on a made-up day passes `offsetMs` (real time minus the worker's).
 */
export function cloudflareTraceStore(o: { accountId?: string; readToken?: string; service?: string; fetch?: typeof fetch; log?: (line: string) => void; offsetMs?: number }): TraceStore {
  const send = o.fetch ?? fetch, log = o.log ?? ((l) => console.log(l)), shift = o.offsetMs ?? 0, PAGE = 500, PAGES = 20;
  return {
    write: (line) => log(JSON.stringify(line)),
    async read(q) {
      if (!o.accountId || !o.readToken) throw new TraceStoreError("reading traces isn't configured");
      const eq = (key: string, value: string) => ({ key, operation: "eq", type: "string", value });
      const filters = [eq("at", "trace"), eq("org", q.org), ...(o.service ? [eq("$metadata.service", o.service)] : []), ...(q.caseId ? [eq("case_id", q.caseId)] : []), ...(q.eventId ? [eq("event", q.eventId)] : [])];
      const out = new Map<string, TraceLine>();
      let offset: string | undefined;
      for (let page = 0; ; page++) {
        // Never a part of the answer as if it were all of it.
        if (page === PAGES) throw new TraceStoreError("too many traces for one question: ask for a shorter time");
        // A line is stored when its run ends, so the frame is open an hour past the run's start.
        const res = await send(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(o.accountId)}/workers/observability/telemetry/query`, {
          method: "POST", headers: { authorization: `Bearer ${o.readToken}`, "content-type": "application/json" },
          body: JSON.stringify({ queryId: "ledger-desk-traces", view: "events", limit: PAGE, timeframe: { from: q.from + shift, to: q.to + shift + 3_600_000 }, parameters: { filterCombination: "and", filters }, ...(offset ? { offset, offsetDirection: "next" } : {}) }),
        });
        if (!res.ok) throw new TraceStoreError(`the trace store answered ${res.status}`);
        const body = (await res.json()) as { success?: boolean; result?: { events?: { events?: { $metadata?: { id?: string }; source?: unknown }[] } } };
        const events = body.result?.events?.events;
        if (body.success === false || !Array.isArray(events)) throw new TraceStoreError("the trace store gave no usable answer");
        for (const e of events) {
          const l = TraceLine.safeParse(fromSource(e.source));
          if (l.success && wanted(q)(l.data)) out.set(l.data.trace_id, l.data);
        }
        const last = events.at(-1)?.$metadata?.id;
        if (events.length < PAGE || !last || last === offset) break;
        offset = last;
      }
      return [...out.values()].sort(byTime);
    },
  };
}
function fromSource(s: unknown): unknown {
  if (typeof s !== "string") return s;
  try { return JSON.parse(s); } catch { return undefined; }
}
