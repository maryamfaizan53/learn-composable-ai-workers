// Where Pi keeps what it must not forget: memory for one question, a file on a laptop, a Durable Object's own database.
export { MemoryStorage } from "@earendil-works/pi-durable";
export { openHold } from "./hold.ts";
export type { Storage, Wake } from "./loop.ts";
export const fileStorage = async (file: string) => (await import("@earendil-works/pi-durable/storage/sqlite/node")).openNodeSqliteStorage(file);
