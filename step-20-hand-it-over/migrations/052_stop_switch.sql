-- Step 20 of Part III: the stop switch, for each company and each worker, and what arrived while a worker was stopped.
-- A worker nobody ever stopped has no row, and runs. A switch that can't be read is not that: code takes it as stopped.
CREATE TABLE IF NOT EXISTS stop_moves (
  org_id   text NOT NULL,
  id       text NOT NULL,
  seq      bigint GENERATED ALWAYS AS IDENTITY,
  worker   text NOT NULL,
  to_state text NOT NULL CHECK (to_state IN ('stopped', 'running')),
  moved_by text NOT NULL CHECK (moved_by !~ '^(worker|system|partner|buyer):'),   -- a person, always
  reason   text NOT NULL,
  at       timestamptz NOT NULL,
  PRIMARY KEY (org_id, id)
);
CREATE INDEX IF NOT EXISTS stop_moves_worker ON stop_moves (org_id, worker, seq);
CREATE TABLE IF NOT EXISTS held_wakes (
  org_id      text NOT NULL,
  worker      text NOT NULL,
  intake_key  text NOT NULL,                 -- one event is held once, however often it is delivered
  seq         bigint GENERATED ALWAYS AS IDENTITY,
  source      text NOT NULL,
  type        text NOT NULL,
  duty        text NOT NULL,
  says        text NOT NULL,                 -- a line for the person who decides
  raw         text,                          -- what is taken up again, with the same checks as the first time: text, because jsonb would break a signature
  occurred_at timestamptz NOT NULL,
  held_at     timestamptz NOT NULL,
  state       text NOT NULL DEFAULT 'held' CHECK (state IN ('held', 'released', 'ran', 'dropped')),
  decided_by  text CHECK (decided_by !~ '^(worker|system|partner|buyer):'),
  decided_at  timestamptz,
  PRIMARY KEY (org_id, worker, intake_key),
  CHECK ((state = 'held') = (decided_by IS NULL) AND (decided_by IS NULL) = (decided_at IS NULL))
);
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['stop_moves', 'held_wakes'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS tenant ON %I', t);
    EXECUTE format('CREATE POLICY tenant ON %I USING (org_id = current_setting(''app.company_id'', true)) WITH CHECK (org_id = current_setting(''app.company_id'', true))', t);
    EXECUTE format('GRANT SELECT, INSERT ON %I TO ledger_app', t);
  END LOOP;
END $$;
GRANT UPDATE (state, decided_by, decided_at, held_at) ON held_wakes TO ledger_app;
ALTER TABLE intake_log DROP CONSTRAINT IF EXISTS intake_log_decision_check;
ALTER TABLE intake_log ADD CONSTRAINT intake_log_decision_check CHECK (decision IN ('new', 'duplicate', 'late', 'parked', 'unwanted', 'refused', 'held'));
