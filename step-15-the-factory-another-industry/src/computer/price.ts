// What the worker's computer costs. Pure, so a company's file can be checked against it before any machine exists.
/** List prices past the included amounts (24 Dec 2026), for the smallest machine's whole size, busy or idle: never too low. */
export const PER_SECOND_USD = 0.25 * 0.0000025 + 2 * 0.00000007 + (1 / 16) * 0.00002;
export const machineCost = (ms: number) => (Math.max(0, ms) / 1000) * PER_SECOND_USD;
