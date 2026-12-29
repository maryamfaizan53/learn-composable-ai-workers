-- Step 8 of Part III: the intake log. One row for every delivery, written before anything looks at the event, and what intake
-- decided about it once it is known. A row that never got a decision is a delivery that was cut off: the source sends it again.
CREATE TABLE IF NOT EXISTS intake_log (
  org_id       text NOT NULL,
  id           text NOT NULL,
  intake_key   text NOT NULL,                 -- duty, source and event ID
  source       text NOT NULL,
  event_id     text NOT NULL,
  type         text NOT NULL,
  duty         text NOT NULL,
  sender       jsonb NOT NULL,                -- how it was verified, and who: never the text's own word for it
  occurred_at  timestamptz NOT NULL,
  received_at  timestamptz NOT NULL,
  decision     text CHECK (decision IN ('new', 'duplicate', 'late', 'parked', 'unwanted', 'refused')),
  duplicate_of text,
  detail       text,
  seq          bigint GENERATED ALWAYS AS IDENTITY,
  PRIMARY KEY (org_id, id),
  CHECK ((decision = 'duplicate') = (duplicate_of IS NOT NULL) OR decision IS NULL)
);
CREATE INDEX IF NOT EXISTS intake_log_key ON intake_log (org_id, intake_key, seq);
ALTER TABLE intake_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE intake_log FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant ON intake_log;
CREATE POLICY tenant ON intake_log USING (org_id = current_setting('app.company_id', true)) WITH CHECK (org_id = current_setting('app.company_id', true));
GRANT SELECT, INSERT ON intake_log TO ledger_app;
GRANT UPDATE (decision, duplicate_of, detail) ON intake_log TO ledger_app;
