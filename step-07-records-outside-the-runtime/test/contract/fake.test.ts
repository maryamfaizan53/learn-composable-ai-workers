import { createFakeUdhaarPort } from "../../src/records/dsor/fake.ts";
import { runUdhaarPortContract } from "./udhaar-port.contract.ts";

runUdhaarPortContract("fake", async () => createFakeUdhaarPort());
