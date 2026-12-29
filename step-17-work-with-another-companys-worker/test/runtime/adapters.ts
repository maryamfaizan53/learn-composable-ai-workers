// The adapters every conformance case runs on. A new adapter is added here and nowhere else.
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parse } from "yaml";
import { RoleManifest, runtimeOf } from "../../src/contracts/role-manifest.ts";
import type { RuntimePort, WakeCondition } from "../../src/contracts/runtime-port.ts";
import { claudeManagedAgents } from "../../src/runtime/claude-managed-agents/index.ts";
import { piDurable } from "../../src/runtime/pi-durable/index.ts";
import { fileStorage, openHold } from "../../src/runtime/pi-durable/storage.ts";
import type { Step } from "../../src/runtime/step.ts";
import { managedApi } from "./managed-api.ts";
import { CF, CLAUDE, provided } from "./provider.ts";

export type Host = { onRecord?: (runId: string, until: WakeCondition) => Promise<boolean>; now?: () => number };
type Said = { text: string } | { error: string };
/** What a case asks a model for: what it says, and what the provider says it used. `usd` is for one request. */
export type World = { say?: () => Said | Promise<Said>; usage?: { input: number; output: number; usd: number } };
/** The port in front of a stand-in provider: what was asked, and which tools the model was shown. */
export type Asked = Pick<ReturnType<typeof provided>, "port" | "log" | "ask"> & { asked(): number; tools(): { name: string; parameters: { properties: object; required?: string[] } }[] };
/** `asleep`: the runs its store still holds. `close`: the process ends. A new one on the same `file` is the restart; on another, the loss. */
export type Opened = { port: RuntimePort<Step>; models(o?: World): Asked; asleep(): Promise<string[]>; idle(): boolean; close(): Promise<void> };
export const newFile = () => join(mkdtempSync(join(tmpdir(), "run-")), "runs.sqlite");
const ONE = RoleManifest.parse(parse(readFileSync(new URL("../../manifests/ledger-desk-worker@1.10.0.yaml", import.meta.url), "utf8")));
/** Step 14: one manifest names every runtime. Here it is read for a company that runs on this one. */
const manifest = (name: string): RoleManifest => ({ ...ONE, runtime: runtimeOf({ ...ONE, companies: { "a-company": name } }, "a-company") });
export type Adapter = { name: string; manifest: RoleManifest; /** The model its runs are asked of. */ model: typeof CF | typeof CLAUDE; open(file: string, h?: Host): Promise<Opened> };
export const ADAPTERS: Adapter[] = [
  {
    name: "pi-durable", manifest: manifest("pi-durable"), model: CF,
    async open(file, h = {}) {
      const hold = await openHold({ storage: await fileStorage(file), setTimer: (() => () => {}) as never, ...(h.now ? { now: h.now } : {}) });
      const models = (o: World = {}): Asked => {
        const m = provided({ routes: { "watch-bills": CF }, ...(o.say ? { say: { "workers-ai": o.say } } : {}), ...(o.usage ? { usage: o.usage } : {}) });
        return { ...m, asked: () => m.received["workers-ai"].length, tools: () => (JSON.parse(m.received["workers-ai"][0]!) as [unknown, { toolsAdded?: never[] }[]])[1].flatMap((x) => x.toolsAdded ?? []) };
      };
      return { port: piDurable({ hold, ...h }), models, asleep: () => hold.asleep(), idle: () => !hold.next().active, close: () => hold.close() };
    },
  },
  {
    // Nothing of a run is kept by this runtime, so there is no store to open and none to lose.
    name: "claude-managed-agents", manifest: manifest("claude-managed-agents"), model: CLAUDE,
    async open(_file, h = {}) {
      const api = managedApi();
      const models = (o: World = {}): Asked => {
        const from = api.shown.length, m = provided({ routes: { "watch-bills": CLAUDE }, lent: true });
        api.at.brain = o.say ?? (() => ({ text: '{"ok":true}' }));
        // The price of a request is its tokens here: as many as make up the dollars the case asks for.
        api.at.usage = o.usage ? { input: o.usage.usd >= 0.01 ? o.usage.usd / 4e-6 : o.usage.input, output: o.usage.output } : { input: 100, output: 20 };
        return { ...m, asked: () => api.shown.length - from, tools: () => api.shown[from]!.tools.map((t) => ({ name: t.name, parameters: t.input_schema as never })) };
      };
      return { port: claudeManagedAgents({ managed: api.managed, ...h }), models, asleep: async () => [], idle: () => api.sessions.size === 0, close: async () => { if (api.sessions.size) throw new Error("a session was left at Anthropic"); } };
    },
  },
];
export const settled = () => new Promise((r) => setTimeout(r, 40));
