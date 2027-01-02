import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { runTwoCompaniesContract } from "./two-companies.contract.ts";

runTwoCompaniesContract("pglite", async () => ({ db: await pgliteTenantDb({ empty: true }) }));
