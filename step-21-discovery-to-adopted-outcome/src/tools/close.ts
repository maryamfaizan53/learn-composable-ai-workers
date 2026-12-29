// Long work (step 23 of Part II): start the month's close, ask how it goes, and the owner's confirmation, which only a person gives.
import { z } from "zod";
import { ownsJob, type Jobs } from "../process/jobs.ts";
import { seal, unseal } from "../mcp/seal.ts";
import { no, shape, tool } from "./define.ts";

export type CloseEnv = {
  jobs: Jobs;
  sealKey: string; // 32+ characters, a secret
  /** The signed approval link, used when the app can't show a confirmation form. */
  approvalLink(companyId: string, userId: string, jobId: string): Promise<string>;
  /** Re-reads the person's role now (database), before anything consequential. */
  currentRole(companyId: string, userId: string): Promise<string | undefined>;
  now?: () => number;
};
const period = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).describe("The month to close, as yyyy-mm");
const jobId = z.string().min(1).max(100).describe("The job id start_close returned");
const confirmSchema = z.object({ confirm: z.boolean().describe("true = haan, ye hisaab sahi hai") });
const Job = shape({ jobId: z.string(), status: z.string().optional() });

export const closeTools = [
  tool("close", {
    name: "start_close", title: "Start the month's udhaar close", action: "start_close", readOnlyHint: false, destructiveHint: false, idempotentHint: true,
    description: "Starts closing one month's udhaar book. Returns a job id at once; the work runs in the background and later asks the owner to confirm. Starting the same month twice returns the same job.",
    input: z.strictObject({ period }), output: Job,
    async run(lw, { period: p }, { ctx }) {
      const r = await lw.jobs.startClose(ctx, p);
      return { text: `Started. Job id ${r.jobId}. I will need the owner's confirmation when the summary is ready; ask me for its status any time.`, data: { ...r } };
    },
  }),
  tool("close", {
    name: "get_job_status", title: "Status of a job", action: "get_job_status", readOnlyHint: true, destructiveHint: false,
    description: "The status of a job this shop started (running, waiting for the owner, complete, or failed). No record contents.",
    input: z.strictObject({ jobId }), output: Job,
    async run(lw, { jobId: id }, { ctx }) {
      const st = ownsJob(ctx, id) ? await lw.jobs.status(ctx, id) : null;
      return st ? { text: `Job ${st.jobId}: ${st.status}.`, data: { ...st } } : no("No such job for this shop.");
    },
  }),
  tool("close", {
    name: "approve_close", title: "Owner confirms the month's udhaar summary", action: "approve_close", readOnlyHint: false, destructiveHint: false, idempotentHint: true,
    description: "Asks the owner to confirm the month's udhaar summary for a waiting close. The owner answers in the app's own form, or through a signed link if the app has no forms. You cannot confirm for the owner.",
    input: z.strictObject({ jobId }), output: Job,
    async run(lw, { jobId: id }, { ctx }, person) {
      const st = ownsJob(ctx, id) ? await lw.jobs.status(ctx, id) : null;
      if (!st) return no("No such job for this shop.");
      if (st.status !== "waiting") return no(`This close is ${st.status}, not waiting for a confirmation.`);
      const waits = { jobId: id, status: "waiting" };
      const binding = { companyId: ctx.companyId, userId: ctx.userId, tool: "approve_close", args: { jobId: id } };
      const state = person.state(), said = person.said("confirm", confirmSchema);
      if (state !== undefined || said !== undefined) {
        const v = state === undefined ? { ok: false as const, reason: "missing state" } : await unseal(lw.sealKey, state, binding, lw.now?.());
        if (!v.ok) return no(`Refused: ${v.reason}. Ask again.`);
        if (said?.confirm !== true) return { text: "Not confirmed. Nothing changed.", data: waits };
        const role = await lw.currentRole(ctx.companyId, ctx.userId); // authority at the moment of the act
        if (role !== "owner") return no("Refused: only the owner can confirm, checked just now.");
        await lw.jobs.ownerConfirmed(ctx, id);
        return { text: "Confirmed. The close will finish and send the report.", data: { jobId: id, status: "confirmed" } };
      }
      if (!person.canAsk) return { text: `This app can't show a confirmation form. The owner should open this link, sign in and press 'Theek hai': ${await lw.approvalLink(ctx.companyId, ctx.userId, id)}`, data: waits };
      const message = "Is mahine ka udhaar hisaab (WhatsApp par bheja hua) sahi hai? Haan ho to tick karein.";
      return { text: message, ask: { key: "confirm", message, schema: confirmSchema, state: await seal(lw.sealKey, binding, 10 * 60, lw.now?.()) } };
    },
  }),
];
