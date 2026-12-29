// Only what the bundler needs; everything else is in cloudflare.config.ts.
import { defineWranglerConfig } from "wrangler/experimental-config";

export default defineWranglerConfig({
  // Step 13: no runtime for code a model writes (src/browser/no-codemode.ts).
  alias: { "@cloudflare/codemode": "./src/browser/no-codemode.ts" },
});
