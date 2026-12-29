// The OpenAI Agents SDK, in its adapter's folder (step 12). It is the alternative foundation compared in Academy step 16
// and is not used by the deployed worker; only test/openai-worker.test.ts and scripts/live.ts reach it.
import { OpenAIChatCompletionsModel } from "@openai/agents";
import { gatewayClient } from "../../models/gateway-client.ts";

export { Agent, Runner, setTracingDisabled, tool, type Model } from "@openai/agents";

/** An Agents SDK model served by Groq through AI Gateway (the gateway holds Groq's key; step 3). */
export function agentsModel(config: { accountId?: string; gatewayId?: string; gatewayToken?: string }, modelId: string) {
  const client = gatewayClient(config);
  // Two copies of the openai package are installed (one top level, one inside @openai/agents-core), so their
  // types differ though the client works the same at run time. The cast is only for that; D12, 15 Dec 2026.
  return new OpenAIChatCompletionsModel(client as unknown as ConstructorParameters<typeof OpenAIChatCompletionsModel>[0], modelId);
}
