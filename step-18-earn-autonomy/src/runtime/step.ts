// What a run's work is given by its runtime: one way to let a model work with tools. The model port's own answers don't need it:
// while a run is going on they pass through the same loop by themselves (src/models/turn.ts). No runtime is named here.
import type { Models } from "../models/turn.ts";
import type { Used } from "../contracts/runtime-port.ts";
import type { LocalTool } from "../tools/in-process.ts";

export type AgentRun = {
  instructions: string;
  input: string;
  tools: readonly LocalTool[];
  /** The model port's registry for this company and task, and the model it chose. */
  models: Models;
  model: { provider: string; modelId: string };
  /** The same ID asked again is the same question, never a second one. */
  requestId: string;
  /** A conversation that goes on, by name. Absent: the run remembers nothing afterwards. */
  session?: string;
};
export type AgentEnd = { stoppedBy: "answered" | "turns" | "seconds" | "cost" | "error"; /** The model's last message, as the port gives it. */ content: unknown; error?: string; used: Used };
export type Step = { agent(a: AgentRun): Promise<AgentEnd>; used(): Used };
