// The second worker's tests (step 15): the same bricks, built with the clinic's job ("#role" in package.json).
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { conditions: ["clinic-billing-desk"] },
  ssr: { resolve: { conditions: ["clinic-billing-desk"] } },
  test: { include: ["test/clinic/**/*.test.ts"], testTimeout: 60_000, hookTimeout: 60_000 },
});
