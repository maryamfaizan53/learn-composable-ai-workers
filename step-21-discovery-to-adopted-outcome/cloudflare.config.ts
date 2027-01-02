// Ledger Desk's Workers, in the bootcamp's format (cf 1.x). One file, seven modes, each a separate Worker with its own secrets,
// Durable Objects and Workflows:
//   (no mode)          the dev Worker, bricks-step-21-worker
//   --mode staging     never messages anyone on a schedule
//   --mode production
//   --mode free        step 19's trial on Cloudflare's free plan: one made-up bakery and the bills duty
//   --mode sources     the sandbox sources Worker (sources/): test data only, never production
//   --mode free-close  the same close worker beside the free worker, on the trial's made-up day (npm run free:close)
//   --mode close       the close worker (step 16), which takes work from the dev Worker and gives none
//   --mode provider    the stand-in payment provider (provider/), test mode: simulation, never production
//   --mode partner     the stand-in for Metro Flour's own agent (partner/, A2A): simulation, never production
//   --mode portal      the stand-in Metro Flour portal (portal/): simulation, never production
// Nothing here deploys by itself: every deploy needs the founder's yes (docs/deploy.md). No secret is ever in this file.
import { bindings, defineConfig, defineContainer, exports, triggers } from "cf/config";

const MODEL_ID = bindings.text("openai/gpt-oss-120b");
/** My workers.dev name. Another Cloudflare account has another one: set WORKERS_SUBDOMAIN in the terminal before a deploy. */
const SUBDOMAIN = process.env.WORKERS_SUBDOMAIN || "kiryana-ai";
const TRIAL_DAY = "2027-03-03";
const EVENTS_QUEUE = "bricks-step-21-events";
const EVERY_15_MINUTES = "*/15 * * * *", MONTH_END_AND_REMINDER = "0,30 18,19 * * *", NIGHTLY = "0 3 * * *", WATCH = "1-59/15 * * * *"; // :01, :16, :31 and :46, one minute behind the tick, so a brief that is 15 minutes late is told at 07:46
const crons = (...schedules: string[]) => schedules.map((schedule) => triggers.scheduled({ schedule }));
/** The free plan allows 5 Crons for the whole account, so the free mode has one for both. Each still gets its own run, at its own minute. */
const TICK_AND_WATCH = "0,1,15,16,30,31,45,46 * * * *";
/** FREE_CRON=off in the terminal deploys the free mode without a Cron: it still answers the queue, and never wakes by itself. */
const freeCrons = (...schedules: string[]) => (process.env.FREE_CRON === "off" ? [] : crons(...schedules));
/** One Cron wakes every company in this list, so a new company is a line here and never a new Cron (my choice 8.3). */
const SUNRISE = { tenant: "sunrise-bakery", timeZone: "Asia/Karachi" }, CRESCENT = { tenant: "crescent-sweets", timeZone: "Asia/Karachi" };

/** The worker consumes source events (step 6). What fails every retry goes to the dead-letter queue, kept for a person. */
const events = triggers.queue({ name: EVENTS_QUEUE, maxBatchSize: 25, maxBatchTimeout: 5, maxRetries: 5, deadLetterQueue: `${EVENTS_QUEUE}-dlq` });

/** Step 16: one queue to each worker. What fails every try goes to that queue's dead-letter queue, and the bills worker reads both
 *  of those, because the task and its owner are its own. */
const TO_CLOSE = "bricks-step-21-close-handoffs", TO_WORKER = "bricks-step-21-worker-handoffs";
const handoffQueue = (name: string) => triggers.queue({ name, maxBatchSize: 5, maxBatchTimeout: 2, maxRetries: 5, deadLetterQueue: `${name}-dlq` });
const deadLetters = (name: string) => triggers.queue({ name: `${name}-dlq`, maxBatchSize: 5, maxBatchTimeout: 2, maxRetries: 5 });
const handoffQueues = { CLOSE_HANDOFFS: bindings.queue({ name: TO_CLOSE }), WORKER_HANDOFFS: bindings.queue({ name: TO_WORKER }) };

/** Step 14: the worker's computer, for the dev Worker only. It needs the Workers Paid plan and Docker on the computer that
 *  deploys. The machine starts only from src/computer/machine.ts, one per company, with no internet. */
const computer = defineContainer({
  name: "bricks-step-21-worker-workercomputer",
  schedulingPolicy: "durable-object",
  images: { workspace: { dockerfile: "./computer/Dockerfile", buildContext: "." } },
});

const base = {
  compatibilityDate: "2026-12-29",
  // global_fetch_strictly_public: without it, this Worker can't fetch the sources Worker on the same workers.dev account.
  compatibilityFlags: ["nodejs_compat", "global_fetch_strictly_public"],
  entrypoint: "src/worker/index.ts",
  // Run the Worker next to the database: without this, each /mcp call took 5 to 6 seconds of round trips to Neon.
  placement: { mode: "smart" as const },
  // Step 3: the trace store. Every line is kept (the sampling is mine, after redaction), and Cloudflare's own line per
  // request is off, because it holds the whole URL, and an approval link's URL holds its token.
  observability: { logs: { enabled: true, headSamplingRate: 1, invocationLogs: false }, traces: { enabled: false } },
};

const sqlite = () => exports.durableObject({ storage: "sqlite" });
/** The classes and Workflows every mode has. */
const shared = (name: string) => ({
  env: {
    RUN_HOLD: bindings.durableObject({ worker: name, exportName: "RunHold" }), // step 12: each company's sleeping runs
    CONVERSATION: bindings.durableObject({ worker: name, exportName: "Conversation" }),
    COORDINATOR: bindings.durableObject({ worker: name, exportName: "WorkerCoordinator" }),
    UDHAAR_CLOSE: bindings.workflow({ name: `${name}-udhaar-close`, worker: name, exportName: "UdhaarClose" }),
    MORNING_REMINDER: bindings.workflow({ name: `${name}-morning-reminder`, worker: name, exportName: "MorningReminder" }),
    DREAM: bindings.workflow({ name: `${name}-dream`, worker: name, exportName: "Dream" }),
    APPROVAL_LADDER: bindings.workflow({ name: `${name}-approval-ladder`, worker: name, exportName: "ApprovalLadder" }), // step 8 of Part III
    // The deployed version's id, shown on /status.
    CF_VERSION_METADATA: bindings.versionMetadata(),
    TRACE_SERVICE: bindings.text(name),
  },
  exports: {
    Conversation: sqlite(),
    WorkerCoordinator: sqlite(),
    RunHold: sqlite(),
    UdhaarClose: exports.workflow({ name: `${name}-udhaar-close` }),
    MorningReminder: exports.workflow({ name: `${name}-morning-reminder` }),
    Dream: exports.workflow({ name: `${name}-dream` }),
    ApprovalLadder: exports.workflow({ name: `${name}-approval-ladder` }),
  },
});
/** Step 13: Browser Run. Sessions are opened only in src/browser/session.ts, each with its own company's list of hosts. */
const browser = (name: string) => ({ BROWSER: bindings.browser({}), BROWSER_RUNNER: bindings.durableObject({ worker: name, exportName: "BrowserRunner" }) });

// Read-only fixtures; no database. Step 11 adds two sandbox actions: their receipts live in a Durable Object, one per company,
// and only ACTIONS_TOKENS (a second secret) may act. Secrets, never in this file: SOURCES_TOKENS (token to tenant),
// ACTIONS_TOKENS and EVENTS_SIGNING_KEY.
const SOURCES = "bricks-step-21-sources";
const sourcesWorker = {
  worker: {
    name: SOURCES, entrypoint: "sources/src/index.ts", compatibilityDate: base.compatibilityDate, compatibilityFlags: ["nodejs_compat"],
    env: {
      SANDBOX: bindings.durableObject({ worker: SOURCES, exportName: "SandboxState" }),
      EVENTS: bindings.queue({ name: EVENTS_QUEUE }), // step 6: the only producer of the events queue
    },
    exports: { SandboxState: sqlite() },
  },
};
/** Step 9: the stand-in Metro Flour portal (simulation), a website of its own. Its day is fixed to the reference week, so its
 *  statement and the books agree. Secrets: PORTAL_ACCOUNTS and PORTAL_CONTROL_TOKENS. */
const PORTAL = "bricks-step-21-portal";
const portalWorker = {
  worker: {
    name: PORTAL, entrypoint: "portal/src/index.ts", compatibilityDate: base.compatibilityDate, compatibilityFlags: ["nodejs_compat"],
    env: { PORTAL: bindings.durableObject({ worker: PORTAL, exportName: "PortalState" }), PORTAL_NOW: bindings.text("2027-03-04T09:00:00+05:00") },
    exports: { PortalState: sqlite() },
  },
};
/** Step 17: questions from partners' agents wait on their own queue, and what fails every try is read back from its dead-letter
 *  queue, so the partner sees `failed`. The stand-in partner is a website of its own: simulation. */
const FROM_PARTNERS = "bricks-step-21-partner-events", PARTNER = "bricks-step-21-partner";
const partnerWorker = {
  worker: {
    name: PARTNER, entrypoint: "partner/src/index.ts", compatibilityDate: base.compatibilityDate, compatibilityFlags: ["nodejs_compat"],
    env: { PARTNER: bindings.durableObject({ worker: PARTNER, exportName: "PartnerState" }) }, exports: { PartnerState: sqlite() },
  },
};
/** Step 19: the stand-in payment provider, test mode only. Its records are its own, so they can disagree with the worker's. */
const PROVIDER = "bricks-step-21-provider";
const providerWorker = {
  worker: {
    // Its signed events go to the worker, on the same workers.dev account: without the second flag that fetch is refused.
    name: PROVIDER, entrypoint: "provider/src/index.ts", compatibilityDate: base.compatibilityDate, compatibilityFlags: base.compatibilityFlags,
    env: { LEDGER: bindings.durableObject({ worker: PROVIDER, exportName: "ProviderState" }) }, exports: { ProviderState: sqlite() },
  },
};
/** Step 16: the close worker. Its bundle holds its own job alone (npm run deploy:close picks it), and its secrets are DATABASE_URL
 *  and nothing else: no source, no supplier, no model. */
const CLOSE = "bricks-step-21-close";
const closeWorkerAs = (name: string, more: Record<string, ReturnType<typeof bindings.text>> = {}) => ({
  worker: {
    name, entrypoint: "src/close/worker.ts", compatibilityDate: base.compatibilityDate, compatibilityFlags: ["nodejs_compat"], observability: base.observability,
    triggers: [handoffQueue(TO_CLOSE)],
    env: { ...handoffQueues, TRACE_SERVICE: bindings.text(name), COMPANIES: bindings.text('["sunrise-bakery"]'), ...more },
  },
});
const closeWorker = closeWorkerAs(CLOSE);
/** Test sources may be used here: the sandbox sources and the stand-in portal. Production never has this switch, so its worker
 *  opens no stand-in portal whatever a company's file says (src/browser/company-file.ts). */
const TEST_SOURCES = bindings.text("on");

export default defineConfig((ctx) => {
  switch (ctx.mode) {
    case "staging": {
      const name = "bricks-step-21-worker-staging", s = shared(name);
      return {
        worker: {
          ...base, name,
          env: { ...s.env, ...browser(name), TEST_SOURCES, MODEL_ID, DAILY_TOKEN_CAP: bindings.text("60000"), DAILY_TOKEN_CAP_PER_SHOP: bindings.text("20000") },
          exports: { ...s.exports, BrowserRunner: sqlite(), WorkerComputer: sqlite() },
        },
      };
    }
    case "production": {
      const name = "bricks-step-21-worker-prod", s = shared(name);
      return {
        worker: {
          ...base, name,
          triggers: crons(MONTH_END_AND_REMINDER, NIGHTLY),
          env: { ...s.env, ...browser(name), MODEL_ID, DAILY_TOKEN_CAP: bindings.text("180000"), DAILY_TOKEN_CAP_PER_SHOP: bindings.text("36000") },
          exports: { ...s.exports, BrowserRunner: sqlite(), WorkerComputer: sqlite() },
        },
      };
    }
    // Left out of the trial, because they need the paid plan or a domain: the computer, its bucket and the worker's own email.
    // Left out because the trial doesn't use it: the browser. SIGNUP_ALLOWLIST is left out on purpose: nobody can sign up.
    // Its secrets are set by npm run free:secrets, its clock by npm run free:check (scripts/free-worker.ts).
    case "free": {
      const name = "bricks-step-21-free", s = shared(name);
      return {
        worker: {
          ...base, name,
          triggers: [...freeCrons(TICK_AND_WATCH), events, handoffQueue(TO_WORKER), deadLetters(TO_CLOSE), deadLetters(TO_WORKER), handoffQueue(FROM_PARTNERS), deadLetters(FROM_PARTNERS)], // the free plan allows 5 crons for the whole account
          env: {
            ...s.env, ...handoffQueues, PARTNER_EVENTS: bindings.queue({ name: FROM_PARTNERS }), TEST_SOURCES, MODEL_ID, EVENTS: bindings.queue({ name: EVENTS_QUEUE }),
            HANDOFF_WAIT: bindings.workflow({ name: `${name}-handoff-wait`, worker: name, exportName: "HandoffWait" }),
            TICK_NOW: bindings.workflow({ name: `${name}-tick`, worker: name, exportName: "TickNow" }),
            DAILY_TOKEN_CAP: bindings.text("1"), DAILY_TOKEN_CAP_PER_SHOP: bindings.text("1"), // the older chat worker isn't part of the trial
            BETTER_AUTH_URL: bindings.text(`https://bricks-step-21-free.${SUBDOMAIN}.workers.dev`),
            SOURCES_URL: bindings.text(`https://bricks-step-21-sources.${SUBDOMAIN}.workers.dev/mcp`),
            TENANT_CLOCKS: bindings.text(JSON.stringify([SUNRISE])),
            COMPANY_NAMES: bindings.text('{"sunrise-bakery":"Sunrise Bakery"}'),
            // The bakery lives on 3 March 2027, so the worker's clock stands on that day. Only this mode has it.
            MADE_UP_DAY: bindings.text(TRIAL_DAY),
          },
          exports: { ...s.exports, HandoffWait: exports.workflow({ name: `${name}-handoff-wait` }), TickNow: exports.workflow({ name: `${name}-tick` }) },
        },
      };
    }
    case "sources":
      return sourcesWorker;
    case "portal":
      return portalWorker;
    case "partner":
      return partnerWorker;
    case "provider":
      return providerWorker;
    case "free-close":
      return closeWorkerAs("bricks-step-21-free-close", { MADE_UP_DAY: bindings.text(TRIAL_DAY) });
    case "close":
      return closeWorker;
    default: {
      const name = "bricks-step-21-worker", s = shared(name);
      return {
        worker: {
          ...base, name,
          triggers: [...crons(MONTH_END_AND_REMINDER, NIGHTLY, EVERY_15_MINUTES, WATCH), events, handoffQueue(TO_WORKER), deadLetters(TO_CLOSE), deadLetters(TO_WORKER), handoffQueue(FROM_PARTNERS), deadLetters(FROM_PARTNERS)],
          env: {
            ...s.env, ...browser(name), ...handoffQueues, PARTNER_EVENTS: bindings.queue({ name: FROM_PARTNERS }), TEST_SOURCES, MODEL_ID,
            HANDOFF_WAIT: bindings.workflow({ name: `${name}-handoff-wait`, worker: name, exportName: "HandoffWait" }),
            COMPUTER: bindings.durableObject({ worker: name, exportName: "WorkerComputer" }),
            WORKING_FOLDERS: bindings.r2({ name: "bricks-step-21-folders" }),
            // Step 10: mail to the worker's own address goes onto the queue, and its own email leaves through Email Sending.
            // Once you have a domain, add WORKER_ADDRESSES ('{"bills@sunrise.<domain>":"sunrise-bakery"}').
            WORKER_EMAIL: bindings.sendEmail({}),
            EVENTS: bindings.queue({ name: EVENTS_QUEUE }),
            DAILY_TOKEN_CAP: bindings.text("180000"), DAILY_TOKEN_CAP_PER_SHOP: bindings.text("36000"),
            TENANT_CLOCKS: bindings.text(JSON.stringify([SUNRISE, CRESCENT])),
            COMPANY_NAMES: bindings.text('{"sunrise-bakery":"Sunrise Bakery","crescent-sweets":"Crescent Sweets"}'),
          },
          exports: { ...s.exports, HandoffWait: exports.workflow({ name: `${name}-handoff-wait` }), BrowserRunner: sqlite(), WorkerComputer: exports.durableObject({ storage: "sqlite", container: computer }) },
        },
        containers: [computer],
      };
    }
  }
});
