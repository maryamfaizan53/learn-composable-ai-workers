-- Step 7 of Part III: the door's own book, and who made each line of a case file. Rows are only added: ledger_app may read
-- and insert, never change or remove.
CREATE TABLE IF NOT EXISTS door_lines (
  org_id          text NOT NULL,
  seq             bigint GENERATED ALWAYS AS IDENTITY,
  kind            text NOT NULL CHECK (kind IN ('decision', 'intent', 'outcome')),
  status          text NOT NULL,
  action          text NOT NULL,
  idempotency_key text NOT NULL,
  attempt         integer NOT NULL CHECK (attempt >= 1),
  arguments_hash  text NOT NULL,             -- a hash: the arguments hold names and amounts
  subject         text NOT NULL,             -- the entry of the business record it was decided on
  revision        integer NOT NULL,
  reason          text NOT NULL,
  ksor            jsonb NOT NULL,            -- the documents relied on, each with its version
  actor           text NOT NULL,
  duty            text,
  case_id         text,
  request_id      text NOT NULL,
  at              timestamptz NOT NULL,
  runtime_adapter text NOT NULL,
  worker_version  text NOT NULL,
  PRIMARY KEY (org_id, seq)
);
-- One intent per attempt, whoever asks at the same moment.
CREATE UNIQUE INDEX IF NOT EXISTS door_lines_one_intent ON door_lines (org_id, idempotency_key, attempt) WHERE kind = 'intent';
CREATE INDEX IF NOT EXISTS door_lines_key ON door_lines (org_id, idempotency_key, seq);
ALTER TABLE door_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE door_lines FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant ON door_lines;
CREATE POLICY tenant ON door_lines USING (org_id = current_setting('app.company_id', true)) WITH CHECK (org_id = current_setting('app.company_id', true));
GRANT SELECT, INSERT ON door_lines TO ledger_app;

-- Every line of a case file says which runtime and which worker version made it. Lines from before this step say "unknown".
ALTER TABLE case_records ADD COLUMN IF NOT EXISTS runtime_adapter text NOT NULL DEFAULT 'unknown';
ALTER TABLE case_records ADD COLUMN IF NOT EXISTS worker_version text NOT NULL DEFAULT 'unknown';
