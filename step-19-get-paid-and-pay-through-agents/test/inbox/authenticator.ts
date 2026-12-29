// A passkey device in software, for tests only: it makes a real key pair and real WebAuthn answers, so the server's checks run for real.
import { createHash, generateKeyPairSync, randomBytes, sign } from "node:crypto";

const b64 = (b: Buffer | Uint8Array) => Buffer.from(b).toString("base64url"), sha = (b: Buffer | string) => createHash("sha256").update(b).digest();
const head = (major: number, n: number): Buffer => (n < 24 ? Buffer.from([(major << 5) | n]) : n < 256 ? Buffer.from([(major << 5) | 24, n]) : Buffer.from([(major << 5) | 25, n >> 8, n & 255]));
const cbor = (v: unknown): Buffer => typeof v === "number" ? (v >= 0 ? head(0, v) : head(1, -1 - v)) : typeof v === "string" ? Buffer.concat([head(3, Buffer.byteLength(v)), Buffer.from(v)])
  : Buffer.isBuffer(v) ? Buffer.concat([head(2, v.length), v]) : Buffer.concat([head(5, (v as Map<unknown, unknown>).size), ...[...(v as Map<unknown, unknown>)].flatMap(([k, x]) => [cbor(k), cbor(x)])]);

export function device(origin: string, o: { /** Whether it checks the person's finger or PIN. */ checksPerson?: boolean } = {}) {
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" }), jwk = publicKey.export({ format: "jwk" }), id = randomBytes(32);
  let counter = 0;
  const flags = (o.checksPerson === false ? 0x01 : 0x05);
  const data = (extra: number, tail = Buffer.alloc(0)) => { const c = Buffer.alloc(4); c.writeUInt32BE(++counter); return Buffer.concat([sha(new URL(origin).hostname), Buffer.from([flags | extra]), c, tail]); };
  const client = (type: string, challenge: string) => Buffer.from(JSON.stringify({ type, challenge, origin, crossOrigin: false }));
  return {
    id: b64(id),
    create(options: { challenge: string }) {
      const cose = cbor(new Map<unknown, unknown>([[1, 2], [3, -7], [-1, 1], [-2, Buffer.from(jwk.x!, "base64url")], [-3, Buffer.from(jwk.y!, "base64url")]])), len = Buffer.from([0, id.length]);
      const authData = data(0x40, Buffer.concat([Buffer.alloc(16), len, id, cose]));
      return { id: b64(id), rawId: b64(id), type: "public-key" as const, clientExtensionResults: {}, response: { clientDataJSON: b64(client("webauthn.create", options.challenge)), attestationObject: b64(cbor(new Map<unknown, unknown>([["fmt", "none"], ["attStmt", new Map()], ["authData", authData]]))) } };
    },
    get(options: { challenge: string }) {
      const authData = data(0), c = client("webauthn.get", options.challenge);
      return { id: b64(id), rawId: b64(id), type: "public-key" as const, clientExtensionResults: {}, response: { clientDataJSON: b64(c), authenticatorData: b64(authData), signature: b64(sign("sha256", Buffer.concat([authData, sha(c)]), privateKey)) } };
    },
  };
}
