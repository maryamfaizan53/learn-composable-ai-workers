// The database driver, in one place (step 7). Only src/records/ imports it: the app's own work goes through TenantDb (neon.ts), and
// what must run as the database's owner (sign-in tables, scripts, the founder's outreach list) takes its pool from here.
export { Pool } from "@neondatabase/serverless";
