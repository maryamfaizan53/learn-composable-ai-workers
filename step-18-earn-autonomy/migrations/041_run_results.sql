-- Step 5 of Part III: how every run ended, and the word-for-word text of an answer nobody could use. Rows are only added.
CREATE TABLE IF NOT EXISTS run_results (
  org_id   text NOT NULL,
  id       text NOT NULL,
  seq      bigint GENERATED ALWAYS AS IDENTITY,
  worker   text NOT NULL,
  schema   text NOT NULL,                   -- bookkeeping-result@1: what the result is read back with
  duty     text NOT NULL,
  wake     text NOT NULL,
  event_id text,
  case_id  text,
  status   text NOT NULL CHECK (status IN ('completed', 'quiet', 'refused', 'needs_review', 'failed')),
  code     text,
  result   jsonb NOT NULL,
  at       timestamptz NOT NULL,
  PRIMARY KEY (org_id, id)
);
CREATE INDEX IF NOT EXISTS run_results_at ON run_results (org_id, at);
CREATE TABLE IF NOT EXISTS raw_outputs (
  org_id   text NOT NULL,
  id       text NOT NULL,
  seq      bigint GENERATED ALWAYS AS IDENTITY,
  worker   text NOT NULL,
  duty     text NOT NULL,
  case_id  text,
  event_id text,
  model    text NOT NULL,
  status   text NOT NULL,
  code     text NOT NULL,
  reason   text NOT NULL,
  raw      text NOT NULL,                   -- a model's words: data, never read by the worker
  at       timestamptz NOT NULL,
  PRIMARY KEY (org_id, id)
);
ALTER TABLE run_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE run_results FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant ON run_results;
CREATE POLICY tenant ON run_results USING (org_id = current_setting('app.company_id', true)) WITH CHECK (org_id = current_setting('app.company_id', true));
GRANT SELECT, INSERT ON run_results TO ledger_app;
ALTER TABLE raw_outputs ENABLE ROW LEVEL SECURITY;
ALTER TABLE raw_outputs FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant ON raw_outputs;
CREATE POLICY tenant ON raw_outputs USING (org_id = current_setting('app.company_id', true)) WITH CHECK (org_id = current_setting('app.company_id', true));
GRANT SELECT, INSERT ON raw_outputs TO ledger_app;
