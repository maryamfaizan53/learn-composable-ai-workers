// Signed approval evidence (step 8). The key is the company's own and lives only in the Worker's secrets: a chat message, an
// email, a model or a row somebody edited can't make a signature that fits. Checked again at the moment of acting.
import { Evidence, EVIDENCE_VERSION, type EvidenceClaims } from "../contracts/approval-evidence.ts";
import type { Query } from "../records/db/types.ts";
import { canonical } from "../records/dsor/policy/hash.ts";

export type Signer = { sign(c: EvidenceClaims): Promise<string>; holds(e: Evidence): Promise<boolean> };
const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

export function signer(secret: string): Signer {
  if (secret.length < 32) throw new Error("the approval evidence key is too short");
  const key = crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
  const text = (c: EvidenceClaims) => enc.encode(`ledger-desk/approval-evidence/v${EVIDENCE_VERSION}\n${canonical(c)}`);
  return {
    sign: async (c) => hex(await crypto.subtle.sign("HMAC", await key, text(c))),
    holds: async (e) => crypto.subtle.verify("HMAC", await key, Uint8Array.from(e.signature.match(/../g)!, (h) => parseInt(h, 16)), text(e.claims)),
  };
}

export const keepEvidence = (q: Query, e: Evidence) => q(`INSERT INTO approval_evidence (org_id, approval_id, nonce, claims, signature) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4)`, [e.claims.approvalId, e.claims.nonce, JSON.stringify(e.claims), e.signature]);
export async function evidenceTx(q: Query, approvalId: string): Promise<Evidence | undefined> {
  const r = (await q(`SELECT claims, signature FROM approval_evidence WHERE approval_id = $1`, [approvalId])).rows[0];
  const p = Evidence.safeParse(r);
  return p.success ? p.data : undefined;
}

/** Why this evidence doesn't prove this action, or undefined when it does. Everything it is compared with is read from the records now. */
export async function whyNoProof(s: Signer, e: Evidence | undefined, now: Omit<EvidenceClaims, "version" | "proof" | "nonce" | "at" | "expiresAt">, at: string): Promise<string | undefined> {
  if (!e) return "there is no proof of who approved this";
  if (!(await s.holds(e))) return "the proof of this approval isn't one I signed";
  for (const k of ["orgId", "approvalId", "person", "taskId", "revision", "option", "action", "actionHash"] as const) if (e.claims[k] !== now[k]) return `the proof is for another ${k === "actionHash" ? "amount, payee or text" : k}`;
  if (Date.parse(e.claims.expiresAt) <= Date.parse(at)) return "the proof has ended";
  return undefined;
}
