-- Step 4 of Part III: every action the contract refused, and every one that had to wait for a person. Rows are only added.
CREATE TABLE IF NOT EXISTS action_decisions (
  org_id     text NOT NULL,
  id         text NOT NULL,
  seq        bigint GENERATED ALWAYS AS IDENTITY,
  worker     text NOT NULL,                 -- ledger-desk-worker@1.0.0
  contract   text NOT NULL,                 -- the contract's own version
  action     text NOT NULL,
  decision   text NOT NULL CHECK (decision IN ('deny', 'needs_approval')),
  rule       text NOT NULL,
  reason     text NOT NULL,
  actor      text NOT NULL,                 -- the person or the service identity
  duty       text,
  process    text,
  case_id    text,
  event_id   text,
  request_id text NOT NULL,
  at         timestamptz NOT NULL,
  PRIMARY KEY (org_id, id)
);
CREATE INDEX IF NOT EXISTS action_decisions_at ON action_decisions (org_id, at);
ALTER TABLE action_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE action_decisions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant ON action_decisions;
CREATE POLICY tenant ON action_decisions USING (org_id = current_setting('app.company_id', true)) WITH CHECK (org_id = current_setting('app.company_id', true));
GRANT SELECT, INSERT ON action_decisions TO ledger_app;
