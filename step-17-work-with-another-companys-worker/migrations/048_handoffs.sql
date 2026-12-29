-- Step 16 of Part III: two workers of one company.
-- company_workers: the workers a company has beside its first one, and whether each is switched on. The worker reads it; only the
-- database owner changes it, like worker_principals, whose switch still stops every worker of the company at once.
CREATE TABLE IF NOT EXISTS company_workers (
  org_id text NOT NULL,
  worker text NOT NULL,
  status text NOT NULL CHECK (status IN ('on', 'off')),
  PRIMARY KEY (org_id, worker)
);
-- handoffs: what was handed over, as it was sent, and how it was answered. It is written before anything is queued, so a message
-- that isn't here was never sent by us. An answer is written once.
CREATE TABLE IF NOT EXISTS handoffs (
  org_id      text NOT NULL,
  id          text NOT NULL,
  seq         bigint GENERATED ALWAYS AS IDENTITY,
  from_worker text NOT NULL,
  to_worker   text NOT NULL,
  kind        text NOT NULL,
  task_id     text NOT NULL,
  revision    integer NOT NULL CHECK (revision > 0),
  hops        integer NOT NULL CHECK (hops > 0),
  handoff     jsonb NOT NULL,
  sent_at     timestamptz NOT NULL,
  deadline    timestamptz NOT NULL,
  status      text NOT NULL DEFAULT 'sent' CHECK (status IN ('sent', 'done', 'refused', 'overdue', 'dead')),
  code        text,
  answer      jsonb,
  answered_at timestamptz,
  PRIMARY KEY (org_id, id),
  CHECK ((answer IS NULL) = (status NOT IN ('done', 'refused')))
);
CREATE INDEX IF NOT EXISTS handoffs_task ON handoffs (org_id, task_id, seq);
-- close_items: the close worker's checklist for a month. Lines are only added; the newest line of an item is what holds.
CREATE TABLE IF NOT EXISTS close_items (
  org_id     text NOT NULL,
  seq        bigint GENERATED ALWAYS AS IDENTITY,
  month      text NOT NULL,
  item       text NOT NULL,
  says       text NOT NULL,
  note       text NOT NULL,                 -- a draft for the accountant. Nobody has been sent it
  task_id    text NOT NULL,
  revision   integer NOT NULL,
  handoff_id text NOT NULL,
  at         timestamptz NOT NULL,
  PRIMARY KEY (org_id, handoff_id)
);
DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['company_workers', 'handoffs', 'close_items'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS tenant ON %I', t);
    EXECUTE format('CREATE POLICY tenant ON %I USING (org_id = current_setting(''app.company_id'', true)) WITH CHECK (org_id = current_setting(''app.company_id'', true))', t);
  END LOOP;
END $$;
GRANT SELECT ON company_workers TO ledger_app;
GRANT SELECT, INSERT ON handoffs, close_items TO ledger_app;
GRANT UPDATE (status, code, answer, answered_at) ON handoffs TO ledger_app;
