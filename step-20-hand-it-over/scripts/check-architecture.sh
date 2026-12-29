#!/usr/bin/env bash
# Architecture check: only the model port (src/models/) talks to a model.
# Fails if any file in src/, scripts/ or sources/ outside src/models/:
#   - imports a model client or a provider SDK, in any spelling;
#   - calls a model provider's URL (Groq, OpenAI, Anthropic, AI Gateway, Workers AI REST, Google) or the AI binding;
#   - writes the outbound request log (only the port does);
#   - names a provider key (GROQ_API_KEY, OPENAI_API_KEY, ANTHROPIC_API_KEY), which step 3 removed: keys live in
#     AI Gateway, never in the Worker.
# The Workers' configs (cloudflare.config.ts, wrangler.config.ts) may not bind AI or name a provider key either.
# Tests may use pi-ai's faux provider, which never leaves the machine, so test/ is not scanned.
set -u
cd "$(dirname "$0")/.."

# A model client named in any spelling: `from "x"`, `from 'x'`, `import "x"`, `import("x")`, `require("x")`.
MODULES='@earendil-works/pi-ai(/[^"'"'"'`]*)?|@openai/agents[^"'"'"'`]*|openai(/[^"'"'"'`]*)?|@anthropic-ai/[^"'"'"'`]*|@ai-sdk/[^"'"'"'`]*|ai|workers-ai-provider|groq-sdk|@google/genai|@cloudflare/ai[^"'"'"'`]*'
CLIENTS="(from|import|require)[[:space:]]*\(?[[:space:]]*[\"'\`]($MODULES)[\"'\`]"
PROVIDERS='api\.groq\.com|api\.openai\.com|api\.anthropic\.com|gateway\.ai\.cloudflare\.com|api\.cloudflare\.com/client/v4/accounts/[^"'"'"'`]*/ai/|generativelanguage\.googleapis\.com|\bAI\.run\(|\benv\.AI\b'
KEYS='GROQ_API_KEY|OPENAI_API_KEY|ANTHROPIC_API_KEY'
LOG_WRITES='INSERT[[:space:]]+INTO[[:space:]]+outbound_requests|UPDATE[[:space:]]+outbound_requests'

scan() { grep -rnE --include='*.ts' --include='*.tsx' --include='*.mjs' --include='*.js' "$1" src scripts sources 2>/dev/null | grep -v '^src/models/' | grep -v '^sources/node_modules/' || true; }

# Step 13: the same for Anthropic's SDK, whose sessions are a runtime (Claude Managed Agents). Its Messages API is a model call, and stays out.
# Part III, step 12: the OpenAI Agents SDK is a runtime as well as a client, so its adapter may import it. Its models come from the port.
hits=$(scan "$CLIENTS|$PROVIDERS|$KEYS|$LOG_WRITES" | grep -vE "^src/runtime/openai-agents/[a-z-]+\.ts:[0-9]+:.*[\"']@openai/agents[\"']|^src/runtime/claude-managed-agents/[a-z-]+\.ts:[0-9]+:import Anthropic from [\"']@anthropic-ai/sdk[\"'];$" || true)
config=$(grep -nE "bindings\.ai\(|$KEYS" cloudflare.config.ts wrangler.config.ts || true)
[ -f cloudflare.config.ts ] || config="$config cloudflare.config.ts is missing"

# Step 9: the one exception to the table rules below. Deleting a whole company (src/deletion/delete-company.ts, run by the
# database owner) removes its rows from every table. Only that file, and only a DELETE of all rows of one company.
COMPANY_DELETE='^src/deletion/delete-company\.ts:[0-9]+:  \{ store: "[a-z_]+", count: "SELECT count\(\*\) FROM [a-z_]+ WHERE org_id = \$1", run: "DELETE FROM [a-z_]+ WHERE org_id = \$1", action: "deleted"(, note: "[^"]*")? \},$'

# Step 4: only src/records/ writes the commitment tables; src/money/ imports no model, network or database code.
RECORD_WRITES='(INSERT[[:space:]]+INTO|UPDATE|DELETE[[:space:]]+FROM)[[:space:]]+(tasks|task_revisions|drafts|inbox_entries|brief_items|inbox_reviews)\b'
records=$(grep -rnE --include='*.ts' "$RECORD_WRITES" src scripts sources 2>/dev/null | grep -v '^src/records/' | grep -v '^sources/node_modules/' | grep -vE "$COMPANY_DELETE" || true)
# Step 6: src/intake/event-keys.ts is the only reader (and writer) of event_keys; only src/wake/ writes the
# schedule's record (duty_runs, schedule_wakes).
EVENT_KEYS='(FROM|INTO|UPDATE|JOIN)[[:space:]]+event_keys\b'
eventk=$(grep -rnE --include='*.ts' "$EVENT_KEYS" src scripts sources 2>/dev/null | grep -v '^src/intake/event-keys\.ts:' | grep -v '^sources/node_modules/' | grep -vE "$COMPANY_DELETE" || true)
SCHEDULE_WRITES='(INSERT[[:space:]]+INTO|UPDATE|DELETE[[:space:]]+FROM)[[:space:]]+(duty_runs|schedule_wakes)\b'
schedw=$(grep -rnE --include='*.ts' "$SCHEDULE_WRITES" src scripts sources 2>/dev/null | grep -v '^src/wake/' | grep -v '^sources/node_modules/' | grep -vE "$COMPANY_DELETE" || true)
# Step 5: only src/duties/ writes the duty record.
DUTY_WRITES='(INSERT[[:space:]]+INTO|UPDATE|DELETE[[:space:]]+FROM)[[:space:]]+(duties|duty_versions)\b'
dutyw=$(grep -rnE --include='*.ts' "$DUTY_WRITES" src scripts sources 2>/dev/null | grep -v '^src/duties/' | grep -v '^sources/node_modules/' | grep -vE "$COMPANY_DELETE" || true)
# Step 7: the worker never reads a label. Nothing in src/ names the answer keys or the alerts suite's templates.
LABELS='answer-key|evals/alerts|templates\.yaml'
labels=$(grep -rnE --include='*.ts' "$LABELS" src 2>/dev/null | grep -v '^src/contracts/fixtures\.ts:' || true)
# Step 8: outside text is data. No screen writes HTML from a string: every text is set with textContent.
HTML_SINKS='\.(innerHTML|outerHTML)[[:space:]]*\+?=|insertAdjacentHTML[[:space:]]*\(|document\.write[[:space:]]*\('
sinks=$(grep -rnE --include='*.ts' "$HTML_SINKS" src/screens 2>/dev/null | grep -v '\.generated\.ts:' || true)
# Step 9: only src/memory/ writes corrections, and nothing that reads outside text (duties, intake, wake, interrupt, sources,
# models) may import more of it than apply.ts and the types: an email has no path to a correction.
CORRECTION_WRITES='(INSERT[[:space:]]+INTO|UPDATE|DELETE[[:space:]]+FROM)[[:space:]]+(corrections|memory_sets)\b'
corrw=$(grep -rnE --include='*.ts' "$CORRECTION_WRITES" src scripts sources 2>/dev/null | grep -v '^src/memory/' | grep -v '^sources/node_modules/' | grep -vE "$COMPANY_DELETE" || true)
corri=$(grep -rnE --include='*.ts' "[\"'](\.\./)+memory/" src/duties src/intake src/wake src/inbox/interrupt src/sources src/models src/records 2>/dev/null | grep -vE "memory/(apply|schema)\.ts[\"']" || true)
# Part III, step 10: one memory, asked one way. The tables of memory are read only by src/memory/ (and by the learning that fills one of
# them, the export and the deletion), lessons reach a run only through recallFrom(), and no runtime keeps a memory of its own.
memread=$(grep -rnE --include='*.ts' '(FROM|JOIN)[[:space:]]+(corrections|memory_sets|memory)\b' src scripts 2>/dev/null | grep -vE '^src/(memory|learning|portability|deletion)/' || true)
memside=$(grep -rnE --include='*.ts' '\.(searchLessons|activeLessons)\(|\b(MemorySession|OpenAIConversationsSession|OpenAIResponsesCompactionSession|memory_store_ids?|memoryStores?|memory_20[0-9]{6})\b|beta\.memory' src scripts 2>/dev/null | grep -v '^src/learning/' || true)
memory="$memread$memside"
# Step 10: the worker's identity. Only src/identity/ writes its tables (src/records/ writes the work that waits), and
# activity records are only ever inserted. A company's key (KEY_...) is read from the environment in src/identity/keys.ts
# alone and opened with .reveal() only where a service is called: the model port, the sources client and (step 11) the
# actions client. Every other
# secret is read only in the Worker's own wiring. Email leaves only through src/records/dsor/email-out.ts.
IDENTITY_WRITES='(INSERT[[:space:]]+INTO|UPDATE|DELETE[[:space:]]+FROM)[[:space:]]+(worker_principals|activity_records|spend_entries|worker_emails|received_emails|spending_limits|waiting_work)\b'
idw=$(grep -rnE --include='*.ts' "$IDENTITY_WRITES" src scripts sources 2>/dev/null | grep -v '^src/identity/' | grep -vE '^src/records/(ssor/business\.ts:.*waiting_work|dsor/email-out\.ts:.*worker_emails)' | grep -v '^sources/node_modules/' | grep -vE "$COMPANY_DELETE" || true)
actw=$(grep -rnE --include='*.ts' '(UPDATE|DELETE[[:space:]]+FROM)[[:space:]]+activity_records\b' src scripts 2>/dev/null | grep -vE "$COMPANY_DELETE" || true)
reveal=$(grep -rnE --include='*.ts' '\.reveal\(' src scripts 2>/dev/null | grep -vE '^src/(models/port|sources/client|records/dsor/policy/(sandbox|wire)|browser/wire|partners/wire|commerce/wire)\.ts:' || true)
keyread=$(grep -rnE --include='*.ts' "(env\??\.|env\[[\"'\`]|\{[^}]*)KEY_[A-Z0-9]|SOURCES_TOKENS_BY_TENANT" src 2>/dev/null | grep -vE '^src/identity/keys\.ts:' | grep -vE ':[[:space:]]*(//|\*)' || true)
SECRET_ENV='env\??\.[A-Z0-9_]*(TOKEN|KEY|SECRET|PASSWORD)\b'
secrets=$(grep -rnE --include='*.ts' "$SECRET_ENV" src 2>/dev/null | grep -vE '^src/(worker/index|auth/better-auth|wake/worker-entry)\.ts:|^src/models/port\.ts:.*CLOUDFLARE_ACCOUNT_ID' || true)
sends=$(grep -rnE --include='*.ts' '\bWORKER_EMAIL\b[^:]*\.send\(|binding\.send\(' src scripts 2>/dev/null | grep -v '^src/records/dsor/email-out\.ts:' || true)
# Step 11: the policy. Only src/records/dsor/policy/ writes approvals, grants and actions; only authorize.ts performs an action; only the
# policy's own wiring opens the actions connection. approve.ts is reachable from the inbox alone, and nothing that reads
# outside text, talks to a model or keeps records may import any of src/records/dsor/policy/.
POLICY_WRITES='(INSERT[[:space:]]+INTO|UPDATE|DELETE[[:space:]]+FROM)[[:space:]]+(approvals|standing_grants|authorised_actions)\b'
polw=$(grep -rnE --include='*.ts' "$POLICY_WRITES" src scripts sources 2>/dev/null | grep -v '^src/records/dsor/policy/' | grep -v '^sources/node_modules/' | grep -vE "$COMPANY_DELETE" || true)
perform=$(grep -rnE --include='*.ts' '\.perform\(' src scripts 2>/dev/null | grep -vE '^src/records/dsor/policy/(authorize|wire)\.ts:' || true)
actconn=$(grep -rnE --include='*.ts' '\bconnectActions\b|sandbox_(send_reply|change_run)' src scripts 2>/dev/null | grep -vE '^src/records/dsor/policy/(sandbox|wire)\.ts:' || true)
approver=$(grep -rnE --include='*.ts' "[\"'\`][^\"'\`]*policy/approve\.ts[\"'\`]" src scripts 2>/dev/null | grep -vE '^src/inbox/(inbox|actions|approval-page)\.ts:' || true)
polread=$(grep -rnE --include='*.ts' "[\"'\`](\.\.?/)+(records/)?(dsor/)?policy/" src/duties src/inbox/interrupt src/sources src/models src/records src/memory src/money src/intake src/wake 2>/dev/null | grep -v '^src/records/dsor/' | grep -vE '^src/wake/worker-entry\.ts:.*policy/(carry-on|wire|authorize)\.ts' || true)
policy="$polw$perform$actconn$approver$polread"
# Step 12: only src/stops/ writes stop records, and only what an owner does may lift one; only src/quarantine/ writes what
# was put aside. Nothing that reads outside text may import the lifting.
stopw=$(grep -rnE --include='*.ts' '(INSERT[[:space:]]+INTO|UPDATE|DELETE[[:space:]]+FROM)[[:space:]]+stop_records\b' src scripts sources 2>/dev/null | grep -v '^src/stops/' | grep -v '^sources/node_modules/' | grep -vE "$COMPANY_DELETE" || true)
lift=$(grep -rnE --include='*.ts' '\b(liftTx|setConnector)\b' src scripts 2>/dev/null | grep -vE '^src/(stops/(stops|web)|identity/limits|duties/store)\.ts:' || true)
quarw=$(grep -rnE --include='*.ts' '(INSERT[[:space:]]+INTO|UPDATE|DELETE[[:space:]]+FROM)[[:space:]]+quarantined_items\b' src scripts sources 2>/dev/null | grep -v '^src/quarantine/' | grep -v '^sources/node_modules/' | grep -vE "$COMPANY_DELETE" || true)
safety="$stopw$lift$quarw"
# Step 13: one file opens a browser session, one writes the browser's record, a submit is reached only through the policy,
# and the live link is asked for only where a person takes over.
bopen=$(grep -rnE --include='*.ts' "[\"'\`](agents/browser[^\"'\`]*|@cloudflare/(puppeteer|playwright)[^\"'\`]*|puppeteer[^\"'\`]*|playwright[^\"'\`]*)[\"'\`]|\benv\??\.BROWSER\b|browser-run/devtools" src scripts 2>/dev/null | grep -vE '^src/browser/session\.ts:|^src/browser/runner\.ts:[0-9]+:.*(import type|this\.env\.BROWSER\b)|^scripts/browser-live\.ts:' || true)
bwrite=$(grep -rnE --include='*.ts' '(INSERT[[:space:]]+INTO|UPDATE|DELETE[[:space:]]+FROM)[[:space:]]+browser_(runs|steps|documents)\b' src scripts sources 2>/dev/null | grep -v '^src/browser/store\.ts:' | grep -v '^sources/node_modules/' | grep -vE "$COMPANY_DELETE" || true)
bsubmit=$(grep -rnE --include='*.ts' '\bsubmitAdvice\b' src scripts 2>/dev/null | grep -vE '^(src/(records/dsor/policy/wire|browser/(client|runner|engine))|scripts/browser)\.ts:' || true)
blive=$(grep -rnE --include='*.ts' '\bliveView\b' src scripts 2>/dev/null | grep -vE '^(src/browser/(session|session-options|engine)|scripts/browser-live)\.ts:' || true)
browser="$bopen$bwrite$bsubmit$blive"
# Step 14: one file runs a computer (machine.ts), wired in one place (wire.ts) with the container its own object hands over
# (runner.ts); one file writes the computer's record; and the scripts it runs reach no network, process or environment.
cstart=$(grep -rnE --include='*.ts' "\bctx\.container\b|\bsetInactivityTimeout\(|\benableInternet\b|\bcomputerMachine\(|[\"'\`]@cloudflare/(sandbox|containers)[^\"'\`]*[\"'\`]" src scripts 2>/dev/null | grep -vE '^src/computer/(machine|machine-options)\.ts:|^src/computer/runner\.ts:[0-9]+:.*this\.ctx\.container\b|^src/computer/wire\.ts:[0-9]+:.*computerMachine\(' || true)
cwrite=$(grep -rnE --include='*.ts' '(INSERT[[:space:]]+INTO|UPDATE|DELETE[[:space:]]+FROM)[[:space:]]+computer_(runs|steps|documents)\b' src scripts sources 2>/dev/null | grep -v '^src/computer/store\.ts:' | grep -v '^sources/node_modules/' | grep -vE "$COMPANY_DELETE" || true)
cjobs=$(grep -rnE --include='*.ts' "fetch\(|process\.env|\beval\(|new Function|child_process|node:(net|http|https|http2|dns|tls|dgram|worker_threads|vm)\b|/src/" computer/jobs 2>/dev/null | grep -vE ':[0-9]+:[[:space:]]*(//|\*)' || true)
computer="$cstart$cwrite$cjobs"
# Step 18: only src/allowance/ counts a check, sets an allowance or records an approved extra.
alwrite=$(grep -rnE --include='*.ts' '(INSERT[[:space:]]+INTO|UPDATE|DELETE[[:space:]]+FROM)[[:space:]]+(customer_allowances|allowance_uses|allowance_extras)\b' src scripts sources 2>/dev/null | grep -v '^src/allowance/' | grep -v '^sources/node_modules/' | grep -vE "$COMPANY_DELETE" || true)
# Step 15: the provider switch. Only src/switch/ writes a company's provider policy, key references, routes and
# checkpoints. A policy is set from her page alone, keys and routes by the database owner's script alone, and no code of the
# worker may use the scripts' "any provider".
swrite=$(grep -rnE --include='*.ts' '(INSERT[[:space:]]+INTO|UPDATE|DELETE[[:space:]]+FROM)[[:space:]]+(provider_policies|provider_key_refs|duty_routes|model_checkpoints)\b' src scripts sources 2>/dev/null | grep -v '^src/switch/' | grep -v '^sources/node_modules/' | grep -vE "$COMPANY_DELETE" || true)
sset=$(grep -rnE --include='*.ts' '\b(setPolicy|rotateKey|revokeKey|setRoute|saveProviders)\b' src scripts 2>/dev/null | grep -vE '^(src/switch/(policy|web|key-refs|routes|seed)|scripts/(providers|switch-live))\.ts:' || true)
sany=$(grep -rnE --include='*.ts' '\bANY_PROVIDER\b' src 2>/dev/null | grep -vE '^src/models/(port|index)\.ts:' || true)
switch="$swrite$sset$sany"
# Step 16: only the port runs routes. No other module names a model, and the league and the shadow run stay out of the worker.
rname=$(grep -rnE --include='*.ts' "['\"\`](@cf/|openai/gpt-oss)" src 2>/dev/null | grep -vE '^src/(models/|switch/qualified\.generated\.ts|learning/run\.ts)' || true)
rleague=$(grep -rnE --include='*.ts' '(from|import\()[[:space:]]*["'"'"'][^"'"'"']*league/' src 2>/dev/null | grep -v '^src/league/' || true)
routes="$rname$rleague"
# Step 19: the export and the restore belong to the database owner's scripts. No code of the worker may reach them.
port=$(grep -rnE --include='*.ts' '(from|import\()[[:space:]]*["'"'"'][^"'"'"']*portability/' src sources 2>/dev/null | grep -v '^src/portability/' | grep -v '^sources/node_modules/' || true)
# Part III, step 5: one reader of a model's raw words. Outside src/results/parse.ts no code of the worker picks the text out of an
# answer, takes a code fence off it or cuts JSON out of a sentence. src/models/ hands the raw answer over; scripts/ only measure.
RAW_READS='choices\??\.?\[|\.type[[:space:]]*===?[[:space:]]*["'"'"']text["'"'"'][[:space:]]*\)|\.finalOutput\b|\.(replace|match|split)\([[:space:]]*/[^/]*(```|`\{3\})|(indexOf|lastIndexOf)\([[:space:]]*["'"'"'][{}]["'"'"']'
rawr=$(grep -rnE --include='*.ts' "$RAW_READS" src 2>/dev/null | grep -vE '^src/(results/parse|models/index)\.ts:|\.generated\.ts:|textOf\([a-z]+\.finalOutput\)' || true)
# Part III, step 6: a tool is defined in src/tools/ and nowhere else, and runs only through callTool(), which asks authorize() first.
# The two adapters (src/runtime/pi-durable/tools.ts, src/runtime/openai-agents/worker.ts) turn a finished list into their runtime's shape. sources/ stands in for
# somebody else's server, so it isn't counted.
toolr=$(grep -rnE --include='*.ts' '\b(defineTool|registerTool|registerAppTool)(<[^>]*>)?\(|[^.a-zA-Z]tool\(\{|\b(TOOLS|(book|inbox|close|shopRules|source|computer|skill|entries)Tools)\b.*\.run\(' src scripts 2>/dev/null | grep -vE '^src/(tools/|runtime/(pi-durable/tools|openai-agents/worker)\.ts:)|\.generated\.ts:' || true)
handler=$(grep -rnE --include='*.ts' '\bt\.run\(' src/tools 2>/dev/null | grep -vE '^src/tools/call\.ts:' || true)
identity="$idw$actw$reveal$keyread$secrets$sends"
money=$(grep -rnE --include='*.ts' "from[[:space:]]+[\"'](\.\./(models|db|records|sources|worker|runtime)|@neondatabase|@electric-sql|@modelcontextprotocol|node:(http|https|net))|fetch\(" src/money 2>/dev/null || true)
# Step 7: no other door. (a) Only src/records/ imports the database driver, calls a vendor's API (Meta, Intuit) or writes the
# door's own book. (b) What a runtime runs in, and its tools, have no way out of their own: no table written, no database opened,
# no network and no process started.
driver=$(grep -rnE --include='*.ts' --include='*.mjs' "[\"'\`](@neondatabase/[^\"'\`]*|@electric-sql/[^\"'\`]*|pg|postgres)[\"'\`]" src scripts 2>/dev/null | grep -v '^src/records/' || true)
vendor=$(grep -rnE --include='*.ts' 'graph\.facebook\.com|\.intuit\.com|INSERT[[:space:]]+INTO[[:space:]]+(door_lines|door_decisions|case_records|matters|udhaar_proposals|udhaar_movements|outbox)\b|UPDATE[[:space:]]+(udhaar_proposals|outbox|vendor_connections)\b' src scripts 2>/dev/null | grep -v '^src/records/' | grep -vE '^src/deletion/delete-company\.ts:' | grep -vE '^[^:]+:[0-9]+:[[:space:]]*(//|\*)' || true)
wayout=$(grep -rnE --include='*.ts' "INSERT[[:space:]]+INTO|UPDATE[[:space:]]+[a-z_]+[[:space:]]+SET|DELETE[[:space:]]+FROM|\bwithTenant\(|\bneonTenantDb\b|[^.a-zA-Z]fetch\(|new WebSocket\(|[\"'\`](node:(net|tls|http|https|http2|dgram|child_process|worker_threads)|cloudflare:sockets)[\"'\`]" src/runtime src/tools 2>/dev/null || true)
door="$driver$vendor$wayout"
# Step 8 of Part III, the ambient contracts.
#   Only src/intake/log.ts writes the intake log, and only the wake and the queue take events in, so no work starts another way.
#   Contacts, messages to people, links, passkeys and evidence are written in src/inbox/ alone; evidence by evidence.ts alone.
#   No runtime and no tool sets an alarm, a schedule or a queue message: when the worker wakes next is code's to say.
#   Each function that takes an owner's approval takes it through src/intake/approval.ts.
W='(INSERT[[:space:]]+INTO|UPDATE|DELETE[[:space:]]+FROM)[[:space:]]+'
logw=$(grep -rnE --include='*.ts' "${W}intake_log\b" src scripts 2>/dev/null | grep -v '^src/intake/log\.ts:' | grep -vE "$COMPANY_DELETE" || true)
taken=$(grep -rnE --include='*.ts' '\breceive(<[^(]*>)?\(' src scripts 2>/dev/null | grep -vE '^src/(intake/(receive|queue|approval)|wake/tick|inbox/replies|clinic/intake|handoff/take|partners/take|commerce/arrive)\.ts:' || true)
# Step 15: two workers, one set of bricks. A brick imports nothing of the clinic's, and the clinic nothing of the bookkeeping worker's own duties.
two=$(grep -rnE --include='*.ts' '(from|import)[[:space:](]*["'"'"'][^"'"'"']*clinic/' src 2>/dev/null | grep -v '^src/clinic/' || true)
two="$two$(grep -rnE --include='*.ts' '(from|import)[[:space:](]*["'"'"'](\.\./)+(duties/(bills|close|brief)|sources/bills|wake/(brief|tick)|intake/queue)' src/clinic 2>/dev/null || true)"
peoplew=$(grep -rnE --include='*.ts' "${W}(contact_contracts|contact_opt_outs|person_messages|approval_links|passkeys|passkey_challenges)\b" src scripts 2>/dev/null | grep -v '^src/inbox/' | grep -vE "$COMPANY_DELETE" || true)
evidw=$(grep -rnE --include='*.ts' "${W}approval_evidence\b" src scripts 2>/dev/null | grep -v '^src/inbox/evidence\.ts:' | grep -vE "$COMPANY_DELETE" || true)
wakes=$(grep -rnE --include='*.ts' '\bsetAlarm\(|\.schedule(Every)?\(|\.sendBatch\(|\bsetInterval\(' src/runtime src/tools 2>/dev/null | grep -vE '^src/runtime/pi-durable/object\.ts:[0-9]+:.*this\.ctx\.storage\.setAlarm\(' || true) # step 12: the alarm a sleeping run was parked on
around=$(for f in src/inbox/actions.ts src/inbox/approval-page.ts src/approvals/links.ts src/approvals/entry-link.ts; do grep -q 'takeApproval(' "$f" || echo "$f takes an approval without src/intake/approval.ts"; done)
# Step 16: one file puts a handoff on a queue, a runtime never hands work over, and neither worker imports the other's work.
handq=$(grep -rnE --include='*.ts' '\benqueue\(|(CLOSE|WORKER)_HANDOFFS\b|\bqueues\[[^]]*\]\.send\(' src scripts 2>/dev/null | grep -vE '^src/handoff/(queue|send|take|wire)\.ts:' || true)
handr=$(grep -rnE --include='*.ts' "from[[:space:]]+[\"'](\.\./)+(handoff|close)/" src/runtime src/tools src/models 2>/dev/null || true)
handw=$(grep -rnE --include='*.ts' "from[[:space:]]+[\"'](\.\./)+(duties/(bills|close-changes|brief)|sources|browser|computer|clinic|wake/worker-entry)" src/close 2>/dev/null || true; grep -rnE --include='*.ts' "from[[:space:]]+[\"'](\.\./)+close/" src 2>/dev/null | grep -v '^src/close/' || true)
# Step 17: one folder speaks A2A, no runtime or tool knows a partner, and what comes in at the endpoint can only reach intake.
a2a=$(grep -rnE --include='*.ts' "(from|import|require)[[:space:](]*[\"']@a2a-js/sdk" src scripts sources portal 2>/dev/null | grep -v '^src/partners/a2a/' || true)
partr=$(grep -rnE --include='*.ts' "(from|import)[[:space:](]*[\"'](\.\./)+partners/" src/runtime src/tools src/models 2>/dev/null || true)
partin=$(grep -rnE --include='*.ts' "from[[:space:]]+[\"'](\.\./)+(runtime|duties|wake|handoff|models|tools|sources|records)/" src/partners/a2a src/intake/partner.ts 2>/dev/null | grep -vE ':import type |intake/partner\.ts:[0-9]+:.*records/ssor/partners' || true)
# Step 18: a rung is read by the gate and moved in one file. No runtime, tool, model or skill knows the ledger exists.
ledgerw=$(grep -rnE --include='*.ts' '(INSERT[[:space:]]+INTO|UPDATE|DELETE[[:space:]]+FROM)[[:space:]]+(autonomy_moves|own_receipts)' src scripts 2>/dev/null | grep -vE '^src/(autonomy/ledger|deletion/delete-company)\.ts:' || true)
ledgerr=$(grep -rnE --include='*.ts' "(from|import)[[:space:](]*[\"']((\.\.?/)+autonomy/|\./autonomy/)" src/runtime src/tools src/models src/mcp src/channels 2>/dev/null || true)
rungs=$(grep -rnE --include='*.ts' '\brungsNow\(' src scripts 2>/dev/null | grep -vE '^src/(role/gate|autonomy/[a-z-]+)\.ts:' || true)
# Step 19: money. One folder keeps its records and speaks to a payment provider or a checkout protocol. No runtime, tool, model or channel
# reaches it, the switch and a mandate are written in one file each, and there is no live key anywhere.
moneyw=$(grep -rnE --include='*.ts' '(INSERT[[:space:]]+INTO|UPDATE|DELETE[[:space:]]+FROM)[[:space:]]+(supplier_payments|payees|desk_invoices|checkouts|provider_events)\b' src scripts 2>/dev/null | grep -vE '^src/(commerce/[a-z-]+|deletion/delete-company)\.ts:' || true)
moneys=$(grep -rnE --include='*.ts' '(INSERT[[:space:]]+INTO|UPDATE|DELETE[[:space:]]+FROM)[[:space:]]+(pay_switch_moves|payment_mandates)\b' src scripts 2>/dev/null | grep -vE '^src/(commerce/store|deletion/delete-company)\.ts:' || true)
moneyr=$(grep -rnE --include='*.ts' "(from|import)[[:space:](]*[\"']((\.\.?/)+commerce/|\./commerce/)" src/runtime src/tools src/models src/mcp src/channels 2>/dev/null || true)
moneysdk=$(grep -rnE --include='*.ts' "(from|import|require)[[:space:](]*[\"'](stripe|@stripe/[^\"']*|x402[^\"']*|@coinbase/[^\"']*|@ucp[^\"']*|@agentic-commerce[^\"']*)[\"']" src scripts 2>/dev/null | grep -vE '^src/commerce/(provider|acp)\.ts:' || true)
moneylive=$(grep -rnE '\b(sk|rk|pk)_live_|mode:[[:space:]]*live' src scripts commerce provider cloudflare.config.ts 2>/dev/null | grep -v 'scripts/check-architecture.sh' || true)
# Step 20: the stop switch. One file writes it and what it held, one screen lets a person start the worker again, no runtime, tool, model or
# channel knows that it exists, and the gate and the principal both ask it, so nothing can act by forgetting to.
haltw=$(grep -rnE --include='*.ts' '(INSERT[[:space:]]+INTO|UPDATE|DELETE[[:space:]]+FROM)[[:space:]]+(stop_moves|held_wakes)\b' src scripts 2>/dev/null | grep -vE '^src/(stop/switch|deletion/delete-company)\.ts:' || true)
haltr=$(grep -rnE --include='*.ts' "(from|import)[[:space:](]*[\"']((\.\.?/)+stop/|\./stop/)" src/runtime src/tools src/models src/mcp src/channels 2>/dev/null || true)
haltg=$(grep -rnE --include='*.ts' '\b(startWorker|decideHeld)\(' src scripts 2>/dev/null | grep -vE '^src/stop/(switch|web)\.ts:' || true)
for f in src/role/gate.ts src/identity/principals.ts src/intake/log.ts; do grep -q 'stop/switch.ts"' "$f" || haltg="$haltg$f doesn't ask the stop switch"$'\n'; done
ambient="$haltw$haltr$haltg$logw$taken$two$peoplew$evidw$wakes$around$handq$handr$handw$a2a$partr$partin$ledgerw$ledgerr$rungs$moneyw$moneys$moneyr$moneysdk$moneylive"
hits="$hits${memory:+$'\n'$memread$'\n'$memside}${ambient:+$'\n'$logw$'\n'$taken$'\n'$two$'\n'$peoplew$'\n'$evidw$'\n'$wakes$'\n'$around$'\n'$handq$'\n'$handr$'\n'$handw$'\n'$a2a$'\n'$partr$'\n'$partin$'\n'$ledgerw$'\n'$ledgerr$'\n'$rungs$'\n'$moneyw$'\n'$moneys$'\n'$moneyr$'\n'$moneysdk$'\n'$moneylive}${door:+$'\n'$driver$'\n'$vendor$'\n'$wayout}${records:+$'\n'$records}${money:+$'\n'$money}${dutyw:+$'\n'$dutyw}${eventk:+$'\n'$eventk}${schedw:+$'\n'$schedw}${labels:+$'\n'$labels}${sinks:+$'\n'$sinks}${corrw:+$'\n'$corrw}${corri:+$'\n'$corri}${identity:+$'\n'$idw$'\n'$actw$'\n'$reveal$'\n'$keyread$'\n'$secrets$'\n'$sends}${policy:+$'\n'$polw$'\n'$perform$'\n'$actconn$'\n'$approver$'\n'$polread}${safety:+$'\n'$stopw$'\n'$lift$'\n'$quarw}${browser:+$'\n'$bopen$'\n'$bwrite$'\n'$bsubmit$'\n'$blive}${computer:+$'\n'$cstart$'\n'$cwrite$'\n'$cjobs}${switch:+$'\n'$swrite$'\n'$sset$'\n'$sany}${routes:+$'\n'$rname$'\n'$rleague}${alwrite:+$'\n'$alwrite}${port:+$'\n'$port}${toolr:+$'\n'$toolr}${handler:+$'\n'$handler}${rawr:+$'\n'$rawr}"

# Part III, step 1: the two rails of docs/worker-bricks.md. Reported until step 11; from step 12 a line under
# either one fails the check, in every kind of quotes, as an import, a dynamic import() or a require().
#   Rail 2a: only src/runtime/<adapter>/ imports a runtime or harness. pi-ai is also allowed in src/models/: it is the port's client.
#   Rail 2b: only src/models/ calls a model provider.
# Not counted, and listed on their own: agents/mcp and agents/browser (Cloudflare's connector and browser libraries, not the
# agent loop) and Pi's helper packages (chord, pi-schema), which leave with the runtime imports beside them.
# A skill can carry scripts of its own, so skills/ is read too.
code() { grep -rnE --include='*.ts' --include='*.tsx' --include='*.mjs' --include='*.js' "$1" src scripts sources portal computer skills 2>/dev/null | grep -v 'node_modules/' | grep -vE '^[^:]+:[0-9]+:[[:space:]]*(//|\*|/\*)' || true; }
IMPORT="(from|import|require)[[:space:]]*\\(?[[:space:]]*[\"'\`]"
END="[\"'\`]"
runtime_all=$(code "$IMPORT(@anthropic-ai/claude-agent-sdk[^\"'\`]*|@earendil-works/pi-durable[^\"'\`]*|@earendil-works/pi-ai[^\"'\`]*|@openai/agents[^\"'\`]*|agents(/[^\"'\`]*)?)$END" | grep -v '^src/runtime/' | grep -vE '^src/models/[^:]+:[0-9]+:.*@earendil-works/pi-ai' || true)
library=$(echo "$runtime_all" | grep -E "[\"'\`]agents/(mcp|browser)" || true)
runtime=$(echo "$runtime_all" | grep -vE "[\"'\`]agents/(mcp|browser)" | grep . || true)
helpers=$(code "$IMPORT@earendil-works/(chord|pi-schema)[^\"'\`]*$END" | grep -v '^src/runtime/' || true)
modelcalls=$(code "$IMPORT(openai|@anthropic-ai/sdk[^\"'\`]*|@ai-sdk/[^\"'\`]+|ai|@google/genai|groq-sdk|workers-ai-provider)$END|\bAI\.run[[:space:]]*\(|https://(api\.openai\.com|api\.anthropic\.com|gateway\.ai\.cloudflare\.com|generativelanguage\.googleapis\.com|api\.groq\.com|api\.cloudflare\.com/client/v4/accounts/[^\"'\`]*/ai/)|\.messages\.(create|stream|parse|toolRunner|batches)\b" | grep -v '^src/models/' | grep -vE "^src/runtime/claude-managed-agents/[a-z-]+\.ts:[0-9]+:import Anthropic from [\"']@anthropic-ai/sdk[\"'];$" || true)
count() { [ -z "$1" ] && echo 0 || echo "$1" | grep -c .; }
show() { [ -z "$1" ] || echo "$1" | cut -c1-200 | sed 's/^/  /'; }
echo "The two rails (a line fails the check), then what is only reported"
echo "Runtime imports outside src/runtime/: $(count "$runtime")"; show "$runtime"
echo "Model calls outside src/models/: $(count "$modelcalls")"; show "$modelcalls"
echo "Pi helper imports beside them (not counted): $(count "$helpers")"; show "$helpers"
echo "Cloudflare connector and browser libraries (not counted): $(count "$library")"; show "$library"

# Rules 3 to 6 of ARCHITECTURE.md, reported the same way. A pattern can't prove these rules, only show where they break today.
#   Rule 3: a channel writes no table itself (SQL that writes, in the folders where people and systems come in).
#   Rule 4: money moves only after authorize(). Today the udhaar door posts on its own check of the owner's "yes".
#   Rule 5: a duty imports no runtime, nor any of Pi's helpers.
#   Rule 6: production's config names no test source, and no company's browser list holds the test sources' own host.
channelw=$(code "(INSERT[[:space:]]+INTO|DELETE[[:space:]]+FROM|UPDATE[[:space:]]+[a-z_]+[[:space:]]+SET)[[:space:]]" | grep -E '^src/(channels|webhook|mcp|api)/' || true)
unasked=$(code "\.postMovement\(" | grep '^src/' | grep -vE '^src/records/dsor/(policy/|(native-neon|quickbooks|fake|qbo-connections)\.ts:)' || true)
#   Allowed calls: a channel calls event intake only. Listed: each file where people come in that imports the udhaar door, a business
#   tool, the policy, the duties, the records or a model (type-only imports are left out: they call nothing).
chancalls=$(code "^import[[:space:]]+(\{|[a-zA-Z*]).*from[[:space:]]+[\"'](\.\./)+(tools|duties|records|models|browser|computer)/" | grep -E '^src/(channels|webhook|mcp|api|inbox)/' | grep -vE ':import type |duties/schema\.ts' || true)
#   Owner approval: every approval enters through src/intake/. From step 8 that is a rule above, not a report.
dutyrt=$(code "$IMPORT(@earendil-works/|@openai/agents|@anthropic-ai/|agents[\"'/])" | grep '^src/duties/' || true)
# Step 9: a host of ours stands in for a supplier only if its company's file says so; the worker then opens it only where
# TEST_SOURCES is on, and production's config never has that switch.
testhosts=$(grep -nE -A1 "^[[:space:]]*host:.*workers\.dev" "${BROWSER_FILES:-browser}"/*.yaml 2>/dev/null | grep -E "simulation:[[:space:]]*false" || true)
prod=$(node --experimental-strip-types --no-warnings --input-type=module-typescript -e '
import config from "./cloudflare.config.ts";
const { worker } = await (config as any)({ mode: "production" });
for (const [name, b] of Object.entries(worker.env)) if (/SOURCES|PORTAL|MADE_UP|ACTIONS_TOKENS|EVENTS/.test(name) || /-sources|bricks-step-20-events/.test(JSON.stringify(b))) console.log(`cloudflare.config.ts production: ${name}`);
' 2>&1) || prod="${prod:-the production config could not be read}"
echo "Rule 3, tables written by a channel itself: $(count "$channelw")"; show "$channelw"
echo "Rule 4, udhaar posted without authorize(): $(count "$unasked")"; show "$unasked"
echo "Rule 5, runtime imports in duties: $(count "$dutyrt")"; show "$dutyrt"
echo "Allowed calls, channels that call past event intake: $(count "$chancalls")"; show "$chancalls"
echo "Rule 6, test sources named in production's config: $(count "$prod")"; show "$prod"
echo "Rule 6, stand-in portals not marked as simulation: $(count "$testhosts")"; show "$testhosts"
echo
switchon=$(echo "$prod" | grep TEST_SOURCES || true)
[ -n "$testhosts$switchon" ] && config="$config"$'\n'"$testhosts$switchon"
rails="$runtime$modelcalls$helpers$dutyrt"
if [ -n "$rails" ]; then
  echo "Architecture check FAILED: only src/runtime/<adapter>/ imports a runtime (or its helpers), and only src/models/ calls a model:"
  show "$runtime"; show "$modelcalls"; show "$helpers"; show "$dutyrt"
fi
if [ -n "$hits$config$rails" ]; then
  echo "Architecture check FAILED: a model client, provider call, provider key or outbound-log write outside src/models/, the database driver or a vendor's API outside src/records/, a runtime or tool with a way out of its own, a commitment-table write outside src/records/, a duty write outside src/duties/, event_keys outside src/intake/event-keys.ts, a schedule write outside src/wake/, a label read from src/, an HTML string written by a screen, a correction written or reachable outside src/memory/, an approval or action outside src/records/dsor/policy/, a browser session opened or a submit made outside its one path, a computer run or recorded outside its one path, a script for it that reaches out, a provider setting written or reachable outside src/switch/ and its script, a model named outside src/models/, the league in the worker, a check counted outside src/allowance/, a company's export or restore reachable from the worker, a model's raw answer read outside src/results/parse.ts, or I/O in src/money/:"
  [ -n "$hits" ] && echo "$hits"
  [ -n "$config" ] && echo "$config"
  exit 1
fi
echo "Architecture check passed: only src/records/ opens the database or calls a vendor, no runtime or tool has a way out of its own, only src/models/ talks to a model, only src/records/ writes tasks, only src/duties/ writes duties, only src/intake/event-keys.ts touches event_keys, only src/memory/ writes corrections, only src/identity/ spends and sends email as the worker, only src/records/dsor/policy/ approves and acts, only src/browser/session.ts opens a browser, only src/computer/machine.ts runs a computer, only src/switch/ sets providers, keys and routes, no module but the port knows a route's models, only src/allowance/ counts checks, only scripts export or restore a company, screens set text only, only src/results/parse.ts reads a model's raw words, src/money/ is pure."
