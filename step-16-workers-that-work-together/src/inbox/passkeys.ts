// Passkeys for approvals (step 8). What the person's device signs is a one-time challenge kept with the hashes it approves, so
// one touch approves exactly one screen. A new passkey counts only a day after it was added, and she is told the moment it is:
// someone who borrows a signed-in phone for ten minutes can't make themselves an approver.
import { generateAuthenticationOptions, generateRegistrationOptions, verifyAuthenticationResponse, verifyRegistrationResponse, type AuthenticationResponseJSON, type RegistrationResponseJSON } from "@simplewebauthn/server";
import type { TenantDb } from "../records/db/types.ts";
import { sha256 } from "../records/dsor/policy/hash.ts";

export const WAIT_BEFORE_USE_MS = 24 * 60 * 60_000;
const CHALLENGE_MS = 5 * 60_000;
export type Site = { origin: string; name: string };
type Who = { companyId: string; userId: string };
type Row = { credential_id: string; public_key: string; counter: string | number; added_at: string };
const rp = (s: Site) => new URL(s.origin).hostname;
const b64 = (u: Uint8Array) => Buffer.from(u).toString("base64url");

const keysOf = (db: TenantDb, w: Who): Promise<Row[]> => db.withTenant(w.companyId, async (q) => (await q(`SELECT credential_id, public_key, counter, added_at FROM passkeys WHERE user_id = $1 AND removed_at IS NULL ORDER BY added_at`, [w.userId])).rows as Row[]);
const remember = (db: TenantDb, w: Who, challenge: string, about: string, now: string) => db.withTenant(w.companyId, async (q) => { await q(`INSERT INTO passkey_challenges (org_id, challenge, user_id, about, expires_at) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4)`, [challenge, w.userId, about, new Date(Date.parse(now) + CHALLENGE_MS).toISOString()]); });
/** Used by one caller only, and only for what it was made for. */
const spend = (db: TenantDb, w: Who, challenge: string, about: string, now: string): Promise<boolean> => db.withTenant(w.companyId, async (q) =>
  (await q(`UPDATE passkey_challenges SET used_at = $4 WHERE challenge = $1 AND user_id = $2 AND about = $3 AND used_at IS NULL AND expires_at > $4 RETURNING challenge`, [challenge, w.userId, about, now])).rows.length === 1);
const challengeOf = (r: { response: { clientDataJSON: string } }): string => { try { return String(JSON.parse(Buffer.from(r.response.clientDataJSON, "base64url").toString("utf8")).challenge ?? ""); } catch { return ""; } };

export async function addOptions(db: TenantDb, w: Who, site: Site, now: string) {
  const have = await keysOf(db, w);
  const o = await generateRegistrationOptions({ rpName: site.name, rpID: rp(site), userName: w.userId, userID: new TextEncoder().encode(await sha256(`${w.companyId}/${w.userId}`)).slice(0, 64), attestationType: "none", authenticatorSelection: { residentKey: "preferred", userVerification: "required" }, excludeCredentials: have.map((k) => ({ id: k.credential_id })) });
  await remember(db, w, o.challenge, "add", now);
  return o;
}
export async function add(db: TenantDb, w: Who, site: Site, response: RegistrationResponseJSON, now: string): Promise<{ ok: boolean }> {
  const challenge = challengeOf(response);
  if (!(await spend(db, w, challenge, "add", now))) return { ok: false };
  const r = await verifyRegistrationResponse({ response, expectedChallenge: challenge, expectedOrigin: site.origin, expectedRPID: rp(site), requireUserVerification: true }).catch(() => undefined);
  if (!r?.verified) return { ok: false };
  const c = r.registrationInfo.credential;
  await db.withTenant(w.companyId, async (q) => { await q(`INSERT INTO passkeys (org_id, credential_id, user_id, public_key, counter, added_at) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5)`, [c.id, w.userId, b64(c.publicKey), c.counter, now]); });
  return { ok: true };
}
export const remove = (db: TenantDb, w: Who, id: string, now: string): Promise<boolean> => db.withTenant(w.companyId, async (q) => (await q(`UPDATE passkeys SET removed_at = $3 WHERE credential_id = $1 AND user_id = $2 AND removed_at IS NULL RETURNING credential_id`, [id, w.userId, now])).rows.length === 1);
export const listOf = async (db: TenantDb, w: Who) => (await keysOf(db, w)).map((k) => ({ id: k.credential_id, addedAt: new Date(k.added_at).toISOString(), countsFrom: new Date(Date.parse(new Date(k.added_at).toISOString()) + WAIT_BEFORE_USE_MS).toISOString() }));

const about = async (taskId: string, revision: number, hashes: readonly string[]) => `approve:${await sha256(JSON.stringify([taskId, revision, [...hashes].sort()]))}`;
export type Screen = { taskId: string; revision: number; hashes: string[] };
/** Undefined when she has no passkey that counts yet. */
export async function approveOptions(db: TenantDb, w: Who, site: Site, s: Screen, now: string) {
  const keys = (await keysOf(db, w)).filter((k) => Date.parse(new Date(k.added_at).toISOString()) + WAIT_BEFORE_USE_MS <= Date.parse(now));
  if (!keys.length) return undefined;
  const o = await generateAuthenticationOptions({ rpID: rp(site), allowCredentials: keys.map((k) => ({ id: k.credential_id })), userVerification: "required" });
  await remember(db, w, o.challenge, await about(s.taskId, s.revision, s.hashes), now);
  return o;
}
/** True only for this person's own passkey, checked by their device, over exactly this screen, once. */
export async function proves(db: TenantDb, w: Who, site: Site, s: Screen, response: AuthenticationResponseJSON, now: string): Promise<boolean> {
  const k = (await keysOf(db, w)).find((x) => x.credential_id === response.id);
  if (!k || Date.parse(new Date(k.added_at).toISOString()) + WAIT_BEFORE_USE_MS > Date.parse(now)) return false;
  const challenge = challengeOf(response);
  if (!(await spend(db, w, challenge, await about(s.taskId, s.revision, s.hashes), now))) return false;
  const r = await verifyAuthenticationResponse({ response, expectedChallenge: challenge, expectedOrigin: site.origin, expectedRPID: rp(site), requireUserVerification: true, credential: { id: k.credential_id, publicKey: new Uint8Array(Buffer.from(k.public_key, "base64url")), counter: Number(k.counter) } }).catch(() => undefined);
  if (!r?.verified) return false;
  await db.withTenant(w.companyId, async (q) => { await q(`UPDATE passkeys SET counter = $2 WHERE credential_id = $1`, [k.credential_id, r.authenticationInfo.newCounter]); });
  return true;
}
