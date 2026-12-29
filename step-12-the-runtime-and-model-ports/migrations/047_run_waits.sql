-- Step 12 of Part III: what each open task's run is waiting for. It is written before a runtime is told to sleep, so a run can
-- always be started again from here, on this runtime or another one. It holds no text: what the task says is in the task.
CREATE TABLE IF NOT EXISTS run_waits (
  org_id    text NOT NULL,
  task_id   text NOT NULL,
  revision  integer NOT NULL CHECK (revision > 0),
  run_id    text NOT NULL,
  adapter   text NOT NULL,
  manifest  text NOT NULL,
  waits_for text[] NOT NULL CHECK (cardinality(waits_for) > 0 AND waits_for <@ ARRAY['event', 'approval', 'reply']),
  until     timestamptz NOT NULL,
  since     timestamptz NOT NULL,
  status    text NOT NULL DEFAULT 'asleep' CHECK (status IN ('asleep', 'ended')),
  ended_why text CHECK (char_length(ended_why) <= 300),
  PRIMARY KEY (org_id, task_id),
  CHECK (starts_with(run_id, org_id || '/')),
  CHECK ((status = 'ended') = (ended_why IS NOT NULL))
);
ALTER TABLE run_waits ENABLE ROW LEVEL SECURITY;
ALTER TABLE run_waits FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant ON run_waits;
CREATE POLICY tenant ON run_waits USING (org_id = current_setting('app.company_id', true)) WITH CHECK (org_id = current_setting('app.company_id', true));
GRANT SELECT, INSERT ON run_waits TO ledger_app;
GRANT UPDATE (revision, run_id, adapter, manifest, waits_for, until, since, status, ended_why) ON run_waits TO ledger_app;
