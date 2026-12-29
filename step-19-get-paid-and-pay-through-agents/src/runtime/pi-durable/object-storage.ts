// A Durable Object's own SQLite, as Pi's store. A file of its own, because only a Worker can import it.
export { openDurableObjectSqliteStorage as objectStorage } from "@earendil-works/pi-durable/storage/sqlite/cloudflare";
