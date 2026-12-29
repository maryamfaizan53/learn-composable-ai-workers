// The Claude and ChatGPT face: an MCP server built per request for one verified member (step 21 of Part II; since step 6 of
// Part III its tools come from src/tools/registry.ts, and this file only puts the pieces together).
// - The tenant (person, company, role) was resolved by the tenant module before this server exists. Every tool asks the Role
//   Contract through the gate first, with the role as it is now, and the door checks again.
// - How a person confirms never passes through the model: the answer comes from the person, in the app's own form.
// - Each call is logged with company, tool and correlation id; never with record contents.
import { McpServer } from "@modelcontextprotocol/server";
import { registerAppResource, RESOURCE_MIME_TYPE } from "@modelcontextprotocol/ext-apps/server";
import { REVIEW_HTML } from "../screens/review.generated.ts";
import { DASHBOARD_HTML } from "../screens/dashboard.generated.ts";
import { INBOX_HTML } from "../screens/inbox.generated.ts";
import { attachSkills, createLedgerSkillSource } from "../skills/source.ts";
import { personEnvelope } from "../contracts/tenant-envelope.ts";
import { createRun, type GateDeps } from "../role/gate.ts";
import type { Door } from "../records/dsor/book-door.ts";
import type { Tenant } from "../tenant/tenant.ts";
import { DASHBOARD_URI, REVIEW_URI, type BookEnv } from "../tools/book.ts";
import type { CloseEnv } from "../tools/close.ts";
import { INBOX_URI, type InboxEnv } from "../tools/inbox.ts";
import type { RulesEnv } from "../tools/shop-rules.ts";
import { exposeOverMcp } from "../tools/mcp.ts";
import type { Env } from "../tools/define.ts";

export type CallLog = (e: { companyId: string; tool: string; correlationId: string; outcome: "ok" | "refused" | "error" }) => void;
export type McpDeps = {
  door: Door; tenant: Tenant;
  /** Reads who this person is now, and writes a refusal down. */
  gate: GateDeps;
  log?: CallLog; correlationId?: () => string;
  /** Skills over MCP and the shop's own rules. Without it, none are offered. */
  skills?: RulesEnv;
  /** The person's inbox. Without it, the inbox tools are not offered. */
  inbox?: InboxEnv;
  /** The clock for read-only views; tests pin it. */
  now?: () => Date;
  entryLink?: BookEnv["entryLink"];
  /** Without these, the long-work tools are not offered. */
  longWork?: CloseEnv;
};

/** One person's tools, whatever exposure carries them. */
export function personEnv(deps: Omit<McpDeps, "log" | "correlationId">): Env {
  const { ctx, role } = deps.tenant;
  return {
    ctx, run: createRun(deps.gate, personEnvelope({ orgId: ctx.companyId, userId: ctx.userId })),
    book: { door: deps.door, role, ...(deps.entryLink ? { entryLink: deps.entryLink } : {}), ...(deps.now ? { now: deps.now } : {}) },
    ...(deps.inbox ? { inbox: deps.inbox } : {}), ...(deps.longWork ? { close: deps.longWork } : {}), ...(deps.skills ? { rules: deps.skills } : {}),
  };
}

export function buildMcpServer(deps: McpDeps) {
  const { ctx } = deps.tenant, id = deps.correlationId ?? (() => crypto.randomUUID());
  const server = new McpServer({ name: "ledger-desk", version: "0.1.0" }, { instructions: "Ledger Desk keeps a small shop's udhaar (credit) book. Every entry is prepared first and posted only after the owner says it is right." });
  const screen = (name: string, uri: string, description: string, html: string) =>
    registerAppResource(server, name, uri, { description }, async () => ({ contents: [{ uri, mimeType: RESOURCE_MIME_TYPE, text: html }] }));
  screen("Udhaar review", REVIEW_URI, "Waiting entries with Haan/Nahi buttons, and who owes what.", REVIEW_HTML);
  screen("Ledger Desk dashboard", DASHBOARD_URI, "Today's total, who owes how much, waiting entries and the last 7 days, from the shop's own books.", DASHBOARD_HTML);
  if (deps.inbox) screen("Ledger Desk inbox", INBOX_URI, "What the worker is doing for you: running, waiting, done or blocked; each item with its sources, draft, decision and history.", INBOX_HTML);
  exposeOverMcp(server, personEnv(deps), { onCall: (c) => deps.log?.({ companyId: ctx.companyId, tool: c.tool, correlationId: id(), outcome: c.outcome }) });
  if (deps.skills) attachSkills(server, createLedgerSkillSource({ shopRules: () => deps.skills!.store.latestApproved(ctx.companyId) }));
  return server;
}
