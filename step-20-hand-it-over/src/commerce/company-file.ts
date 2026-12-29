// Each company's commerce file (commerce/*.yaml, contract: src/contracts/commerce.ts), checked as the Worker starts. A company with no
// file pays nobody and is charged nothing.
import { Commerce } from "../contracts/commerce.ts";
import { FILES as DATA } from "#commerce-files";

export type CommerceBook = ReadonlyMap<string, Commerce>;
export function loadCommerce(data: readonly unknown[]): CommerceBook {
  const out = new Map<string, Commerce>();
  for (const c of data.map((x) => Commerce.parse(x))) {
    if (out.has(c.company)) throw new Error(`two commerce files for ${c.company}`);
    if ([...out.values()].some((o) => o.provider.account === c.provider.account || (c.earns.buyer && o.earns.buyer?.key === c.earns.buyer.key))) throw new Error(`${c.company} shares an account or a buying agent with another company`);
    out.set(c.company, c);
  }
  return out;
}
export const COMMERCE: CommerceBook = loadCommerce(DATA);
/** A stand-in provider is a test source: only a worker whose test sources are on deals with it. Production never has that switch. */
export const liveCommerce = (env: { TEST_SOURCES?: unknown }, all: CommerceBook = COMMERCE): CommerceBook =>
  env.TEST_SOURCES === "on" ? all : new Map([...all].filter(([, c]) => !c.provider.simulation));
