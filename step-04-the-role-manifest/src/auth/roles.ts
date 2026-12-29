// Who may ask the worker for what. The rows live in the Role Contract (manifests/contracts/), as my choices of 13 to 18
// December 2026: staff may SEE balances (who owes what) and the daily list; everything else stays with the owner. The door,
// the API, the MCP server, the WhatsApp channel and every Workflow start read this table; anything not listed is denied.
// "system" is a scheduled process acting for the shop, such as system:export, the founder's answer to a written request.
import { CONTRACT_DATA } from "../role/role.generated.ts";

export type Role = "owner" | "staff" | "system";

type Row = Extract<(typeof CONTRACT_DATA)["may"][number], { kind: "person" }>;
export type Action = Row["name"];
const isRow = (m: (typeof CONTRACT_DATA)["may"][number]): m is Row => m.kind === "person";
export const ROLE_CONTRACT = Object.fromEntries(CONTRACT_DATA.may.filter(isRow).map((m) => [m.name, m.asked_by])) as unknown as { readonly [K in Action]: readonly Role[] };

export function may(role: Role | undefined, action: Action): boolean {
  if (!role || !Object.hasOwn(ROLE_CONTRACT, action)) return false;
  return ROLE_CONTRACT[action].includes(role);
}
