import { createMemoryDoorStore } from "../../src/records/dsor/store.ts";
import { createNeonDoorStore } from "../../src/records/dsor/store-neon.ts";
import { runDoorStoreContract } from "./door-store.contract.ts";
import { pgliteTenantDb } from "./pglite-db.ts";

runDoorStoreContract("memory", async () => createMemoryDoorStore());
runDoorStoreContract("neon (on PGlite)", async () => createNeonDoorStore(await pgliteTenantDb()));
