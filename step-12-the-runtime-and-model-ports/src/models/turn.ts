// Step 12: who asks the model. The port decides which model may answer and reads what comes back; the runtime runs the turn in
// between, in its own loop. While a run's work is going on, its runtime is known here, and the port hands it each turn. Outside
// a run (a script, a qualification) the port asks the model itself.
import { AsyncLocalStorage } from "node:async_hooks";
import type { Models } from "@earendil-works/pi-ai";

/** The last message of the turn, in the port's own shape, with what the whole turn used. */
export type Answered = Awaited<ReturnType<Models["complete"]>>;
export type Turn = (models: Models, model: { provider: string; id: string }, said: { system: string; user: string }, options: Record<string, unknown>) => Promise<Answered>;

const now = new AsyncLocalStorage<Turn>();
export const answeredBy = <T>(turn: Turn, f: () => Promise<T>): Promise<T> => now.run(turn, f);
export const currentTurn = (): Turn | undefined => now.getStore();
export type { Models };
