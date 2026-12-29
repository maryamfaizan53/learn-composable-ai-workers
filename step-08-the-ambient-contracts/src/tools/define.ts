// What a tool is (step 6). One entry per tool: its name, its words for the model, its schemas, its hints, the contract action
// it needs and its code. Both exposures (src/tools/mcp.ts and src/tools/in-process.ts) are made from it and add nothing.
import { z } from "zod";
import type { BookEnv } from "./book.ts";
import type { CloseEnv } from "./close.ts";
import type { ComputerEnv } from "./computer.ts";
import type { InboxEnv } from "./inbox.ts";
import type { RulesEnv } from "./shop-rules.ts";
import type { SourcesEnv } from "./sources.ts";
import type { Run } from "../role/gate.ts";
import type { TenantContext } from "../records/dsor/types.ts";
import type { SkillsEnv } from "./skills.ts";
import type { PeopleEnv } from "./people.ts";
import type { EntriesEnv } from "./entries.ts";

/** Who asks, from the verified sign-in or the duty's own envelope. Never from the arguments. */
export type Who = { ctx: TenantContext; /** The gate: authorize() with this run's envelope. */ run: Run };
/** What the tools of each family reach. A family without its part isn't offered. */
export type Env = Who & { book?: BookEnv; close?: CloseEnv; rules?: RulesEnv; inbox?: InboxEnv; sources?: SourcesEnv; computer?: ComputerEnv; skills?: SkillsEnv; entries?: EntriesEnv; people?: PeopleEnv };
export type Family = Exclude<keyof Env, keyof Who>;

/** A question only the person can answer. The model never sees a way to answer it. */
export type Ask = { key: string; message: string; schema: z.ZodObject; state?: string };
export type Answer = { text: string; data?: Record<string, unknown>; isError?: true; /** For the screen, never for the model. */ meta?: Record<string, unknown>; ask?: Ask };
export type Person = {
  /** Whether this app can show the person a form. In process nobody is there, so it can't. */
  canAsk: boolean;
  said<T>(key: string, schema: z.ZodType<T>): T | undefined;
  state(): string | undefined;
};
export const NOBODY: Person = { canAsk: false, said: () => undefined, state: () => undefined };

export type Tool = {
  name: string;
  title: string;
  description: string;
  input: z.ZodObject | z.ZodDiscriminatedUnion;
  output: z.ZodObject;
  readOnlyHint: boolean;
  destructiveHint: boolean;
  idempotentHint?: boolean;
  /** The action the Role Contract must allow. The contract says which roles may ask for it. */
  action: string;
  family: Family;
  /** Asked and written down like any other, and done even after a no: stopping is never the unsafe side. */
  evenIfRefused?: true;
  /** The screen it opens. `app`: only the screen may call it, so no model is given it. */
  screen?: { uri: string; app?: true };
  /** Whether this company has what it needs. */
  offered?(env: Env): boolean;
  run(env: Env, args: any, person: Person): Promise<Answer>;
};

/** Keeps each handler typed by its own schema and its own part of the environment. */
export function tool<F extends Family, I extends z.ZodObject | z.ZodDiscriminatedUnion>(family: F, t: Omit<Tool, "run" | "input" | "family" | "offered"> & {
  input: I; offered?(part: NonNullable<Env[F]>, env: Env): boolean;
  run(part: NonNullable<Env[F]>, args: z.output<I>, who: Who, person: Person): Promise<Answer>;
}): Tool {
  const { run, offered, ...rest } = t;
  return {
    ...rest, family,
    offered: (env) => env[family] !== undefined && (!offered || offered(env[family]!, env)),
    run: (env, args, person) => run(env[family]!, args, env, person),
  };
}
export const no = (text: string): Answer => ({ isError: true, text });
/** An answer whose shape depends on how it went. The fields named are the ones a caller may rely on. */
export const shape = <S extends z.ZodRawShape>(s: S) => z.looseObject(s);
