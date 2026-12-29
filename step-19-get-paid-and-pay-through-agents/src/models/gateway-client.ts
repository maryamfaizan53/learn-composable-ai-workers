// The OpenAI client, pointed at Groq through AI Gateway (the gateway holds Groq's key; step 3). Only src/models/ may hold a client
// that reaches a provider, so the comparison foundation of Academy step 16 gets it from here. The deployed worker doesn't use it.
import OpenAI from "openai";

export function gatewayClient(config: { accountId?: string; gatewayId?: string; gatewayToken?: string }): OpenAI {
  return new OpenAI({ apiKey: "held-by-ai-gateway", baseURL: `https://gateway.ai.cloudflare.com/v1/${config.accountId}/${config.gatewayId}/groq`, defaultHeaders: { "cf-aig-authorization": `Bearer ${config.gatewayToken}`, Authorization: null as unknown as string } });
}
