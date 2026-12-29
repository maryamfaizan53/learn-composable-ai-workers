-- Step 21 of Part III: a pilot at one company. A company that never had one has no row, and nothing here touches it. A pilot that
-- can't be read is not that: code takes it as shadow.
CREATE TABLE IF NOT EXISTS pilot_moves (
  org_id    text NOT NULL,
  id        text NOT NULL,
  seq       bigint GENERATED ALWAYS AS IDENTITY,
  to_state  text NOT NULL CHECK (to_state IN ('shadow', 'acting', 'ended')),
  contract  text NOT NULL CHECK (contract ~ '^[0-9a-f]{64}$'),           -- the outcome contract this pilot is measured against, by its hash
  kept      jsonb NOT NULL,                                               -- what stays with this company's people, whatever the pilot shows
  moved_by  text NOT NULL CHECK (moved_by !~ '^(worker|system|partner|buyer):'),   -- a person, always
  reason    text NOT NULL,
  at        timestamptz NOT NULL,
  PRIMARY KEY (org_id, id)
);
-- One case, one side, one line: the worker's result and the clerks' own, marked by a person on the same questions.
CREATE TABLE IF NOT EXISTS pilot_scores (
  org_id    text NOT NULL,
  case_id   text NOT NULL,
  side      text NOT NULL CHECK (side IN ('worker', 'clerks')),
  phase     text NOT NULL CHECK (phase IN ('shadow', 'acting')),
  marks     jsonb NOT NULL,                 -- question ID to true or false
  minutes   numeric(8, 2) NOT NULL CHECK (minutes >= 0),   -- a person's time on this case, by a stopwatch
  marked_by text NOT NULL CHECK (marked_by !~ '^(worker|system|partner|buyer):'),
  at        timestamptz NOT NULL,
  PRIMARY KEY (org_id, case_id, side, phase)
);
-- Was this alert worth it? The person who got it says so.
CREATE TABLE IF NOT EXISTS pilot_alert_marks (
  org_id     text NOT NULL,
  action_key text NOT NULL,
  worth_it   boolean NOT NULL,
  marked_by  text NOT NULL CHECK (marked_by !~ '^(worker|system|partner|buyer):'),
  at         timestamptz NOT NULL,
  PRIMARY KEY (org_id, action_key)
);
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['pilot_moves', 'pilot_scores', 'pilot_alert_marks'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS tenant ON %I', t);
    EXECUTE format('CREATE POLICY tenant ON %I USING (org_id = current_setting(''app.company_id'', true)) WITH CHECK (org_id = current_setting(''app.company_id'', true))', t);
    EXECUTE format('GRANT SELECT, INSERT ON %I TO ledger_app', t);
  END LOOP;
END $$;
-- What was written in shadow is marked as it is written, by the database itself, so no writer can forget it. No person is shown it, then or later.
CREATE OR REPLACE FUNCTION in_shadow() RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT COALESCE((SELECT to_state = 'shadow' FROM pilot_moves WHERE org_id = current_setting('app.company_id', true) ORDER BY seq DESC LIMIT 1), false)
$$;
ALTER TABLE inbox_entries ADD COLUMN IF NOT EXISTS shadow boolean NOT NULL DEFAULT false;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS shadow boolean NOT NULL DEFAULT false;
ALTER TABLE inbox_entries ALTER COLUMN shadow SET DEFAULT in_shadow();
ALTER TABLE tasks ALTER COLUMN shadow SET DEFAULT in_shadow();
