// bricks-step-15-portal: the stand-in for Metro Flour's customer portal. SIMULATION: no real supplier runs it, and every result
// from it is simulation evidence. It is a website of its own on purpose, as a real portal is: a browser whose list holds this
// host can reach nothing else of ours. Its visitors sign in with a password; no token opens it.
import { Tenant } from "../../src/contracts/fixtures.ts";
import { durablePortal, portal, portalControl, PortalState, type Accounts, type PortalDeps } from "./portal.ts";

export { PortalState };
export interface Env {
  /** A secret: {"<user>":{"password":"...","tenant":"sunrise-bakery"}}. Never in a file. */
  PORTAL_ACCOUNTS?: string;
  /** A secret, {"<token>":"sunrise-bakery"}: who may set the drills' switches. The worker never has it. */
  PORTAL_CONTROL_TOKENS?: string;
  /** Its simulated day (a var), or today. */
  PORTAL_NOW?: string;
  PORTAL?: Parameters<typeof durablePortal>[0];
}
const parsed = (s: string | undefined): Record<string, unknown> => { try { return JSON.parse(s ?? "{}") as Record<string, unknown>; } catch { return {}; } };
function depsOf(env: Env): PortalDeps | undefined {
  const accounts = parsed(env.PORTAL_ACCOUNTS) as Accounts;
  return env.PORTAL && Object.keys(accounts).length ? { store: durablePortal(env.PORTAL), accounts, now: () => env.PORTAL_NOW || new Date().toISOString() } : undefined;
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(req.url), d = depsOf(env);
    if (pathname === "/portal" || pathname.startsWith("/portal/")) return d ? portal(req, d) : new Response("the portal is not configured", { status: 503 });
    if (pathname === "/portal-control") {
      const token = req.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1], tokens = parsed(env.PORTAL_CONTROL_TOKENS);
      const who = Tenant.safeParse(token && Object.hasOwn(tokens, token) ? tokens[token] : undefined);
      return d && who.success ? portalControl(req, d, who.data) : new Response("Unauthorized", { status: 401 });
    }
    return new Response("Not found", { status: 404 });
  },
};
