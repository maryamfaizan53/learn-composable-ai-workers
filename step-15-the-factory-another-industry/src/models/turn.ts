// Step 12: who asks the model. The port decides which model may answer and reads what comes back; the runtime runs the turn in
// between, in its own loop. While a run's work is going on, its runtime is known here, and the port hands it each turn. Outside
// a run (a script, a qualification) the port asks the model itself.
import { AsyncLocalStorage } from "node:async_hooks";
import type { Models } from "@earendil-works/pi-ai";

/** The last message of the turn, in the port's own shape, with what the whole turn used. */
export type Answered = Awaited<ReturnType<Models["complete"]>>;
export type Turn = (models: Models, model: { provider: string; id: string }, said: { system: string; user: string }, options: Record<string, unknown>) => Promise<Answered>;

/** Step 13: a runtime that reaches a provider by itself lends the port its way there, for as long as the run lasts. */
export type Lent = { provider: string; stream: (model: any, said: any, options: any) => any };
const now = new AsyncLocalStorage<{ turn: Turn; lent?: Lent }>();
export const answeredBy = <T>(turn: Turn, f: () => Promise<T>, lent?: Lent): Promise<T> => now.run({ turn, ...(lent ? { lent } : {}) }, f);
export const currentTurn = (): Turn | undefined => now.getStore()?.turn;
export const lentFor = (provider: string): Lent["stream"] | undefined => { const l = now.getStore()?.lent; return l?.provider === provider ? l.stream : undefined; };
export type { Models };
