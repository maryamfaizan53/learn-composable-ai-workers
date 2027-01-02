// Step 17: makes the keys between one company and one partner. The private ones go into a file of yours, never into this repo;
// the partner's public card key goes into the company's partner file, and only a person runs this.
//   npm run partner:keys -- ours <file>                      our own card's key, for the secret AGENT_CARD_KEY
//   npm run partner:keys -- standin <company> <partner> <file>   everything for our stand-in partner, and its public key into partners/
//   npm run partner:keys -- pin <company> <partner> <card key file>   a classmate's or a supplier's PUBLIC key, given to you by a person
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import { parse } from "yaml";
import { PartnerFile, PublicKey } from "../src/contracts/partner.ts";
import { keyName } from "../src/identity/keys.ts";

const [what, ...a] = process.argv.slice(2), root = resolve(import.meta.dirname, "../..");
const stop = (why: string): never => { console.error(why); process.exit(1); };
function secretFile(path: string | undefined): string {
  const p = resolve(path ?? stop("name a file outside this repo for the secrets")), r = relative(root, p);
  if (!r.startsWith("..")) stop("that file is inside the repo. Secrets go somewhere else.");
  if (existsSync(p)) stop(`${p} exists already. I don't write over keys.`);
  return p;
}
const save = (p: string, o: unknown) => writeFileSync(p, `${JSON.stringify(o, null, 2)}\n`, { mode: 0o600, flag: "wx" });
const random = () => Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64url");
async function pair(kid: string) {
  const k = (await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"])) as { privateKey: CryptoKey }, j = (await crypto.subtle.exportKey("jwk", k.privateKey)) as { x?: string; y?: string; d?: string };
  const pub = { kty: "EC" as const, crv: "P-256" as const, x: j.x!, y: j.y! };
  return { own: { kid, jwk: { ...pub, d: j.d! } }, pub: { kid, jwk: pub } };
}
function pin(company: string, partner: string, key: unknown) {
  const path = resolve(import.meta.dirname, `../partners/${company}.yaml`), k = PublicKey.parse(key), text = readFileSync(path, "utf8"), f = PartnerFile.parse(parse(text)), p = f.partners.find((x) => x.id === partner) ?? stop(`${company} has no partner ${partner}`);
  const old = p.card.signed_by.map((x) => x.kid), at = text.search(new RegExp(`- id: ${partner}\\r?\\n`)), from = text.indexOf("- { kid:", at), to = text.indexOf("}", text.indexOf("}", from) + 1) + 1;
  const next = `${text.slice(0, from)}- { kid: ${JSON.stringify(k.kid)}, jwk: ${JSON.stringify(k.jwk)} }${text.slice(to)}`;
  PartnerFile.parse(parse(next));
  writeFileSync(path, next);
  console.log(`${path}: ${partner}'s card must now be signed by ${k.kid} (was ${old.join(", ")}). Run npm run equipment:build, read the change, and commit it.`);
}
if (what === "ours") { const f = secretFile(a[0]); save(f, (await pair(`ledger-desk-${Date.now()}`)).own); console.log(`Written. Its content is the secret AGENT_CARD_KEY.`); }
else if (what === "standin") {
  const [company = stop("which company?"), partner = stop("which partner?"), file] = a, f = secretFile(file), k = await pair(`${partner}-${Date.now()}`), p = PartnerFile.parse(parse(readFileSync(resolve(import.meta.dirname, `../partners/${company}.yaml`), "utf8"))).partners.find((x) => x.id === partner) ?? stop("no such partner");
  if (!p.simulation) stop(`${partner} isn't a stand-in, so its keys are made by them, not by us`);
  const out = random(), inn = random();
  save(f, { worker: { [keyName(company, p.calls.key as `partner-${string}`)]: out, ...(p.asks ? { [keyName(company, p.asks.key as `partner-${string}`)]: inn } : {}) }, partner: { PARTNER_CARD_KEY: JSON.stringify(k.own), CUSTOMER_KEYS: JSON.stringify([out]), CONTROL_TOKEN: random() }, the_partner_shows_us: inn });
  pin(company, partner, k.pub);
} else if (what === "pin") {
  const key = JSON.parse(readFileSync(a[2] ?? stop("which file has its public key?"), "utf8"));
  if (key?.jwk?.d) stop("that file holds a PRIVATE key. Tell them to make a new one, and to send only the public part.");
  pin(a[0] ?? stop("which company?"), a[1] ?? stop("which partner?"), key);
} else stop("say ours, standin or pin");
