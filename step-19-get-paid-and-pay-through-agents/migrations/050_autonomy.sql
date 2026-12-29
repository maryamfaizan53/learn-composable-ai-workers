-- Step 18 of Part III: how far the worker may go by itself, one row for each move of a rung. The file in autonomy/ says where each
-- kind of action started; from the first row on, the rows say where it is. They are only ever added.
-- The database holds the rule too: up is one rung, by a named person, on her signed approval. Down is by a rule, by nobody.
CREATE TABLE IF NOT EXISTS autonomy_moves (
  org_id      text NOT NULL,
  id          text NOT NULL,
  seq         bigint GENERATED ALWAYS AS IDENTITY,
  move_key    text NOT NULL,                -- the same cause moves a rung once
  worker      text NOT NULL,
  duty        text NOT NULL,
  type        text NOT NULL,
  from_rung   integer NOT NULL CHECK (from_rung BETWEEN 0 AND 4),
  to_rung     integer NOT NULL CHECK (to_rung BETWEEN 0 AND 4),
  why         text NOT NULL CHECK (why IN ('granted', 'correction', 'rejection', 'safety-failure', 'needless-alert', 'manifest-change', 'runtime-change', 'model-change', 'skill-change', 'duty-change')),
  detail      text NOT NULL,
  evidence    jsonb,
  granted_by  text,
  approval_id text,
  proved      jsonb NOT NULL,               -- what the worker was: manifest, runtime, model, skills, duty version
  at          timestamptz NOT NULL,
  PRIMARY KEY (org_id, id),
  UNIQUE (org_id, move_key),
  FOREIGN KEY (org_id, approval_id) REFERENCES approvals (org_id, id),
  CHECK (CASE WHEN why = 'granted' THEN to_rung = from_rung + 1 AND granted_by IS NOT NULL AND approval_id IS NOT NULL AND evidence IS NOT NULL
              ELSE to_rung <= from_rung AND granted_by IS NULL AND approval_id IS NULL END)
);
CREATE INDEX IF NOT EXISTS autonomy_moves_latest ON autonomy_moves (org_id, worker, duty, type, seq DESC);

-- What the worker did in Ledger Desk's own records on an approval: the receipt, in the same transaction as the act.
CREATE TABLE IF NOT EXISTS own_receipts (
  org_id     text NOT NULL,
  action_key text NOT NULL,
  action     text NOT NULL,
  params     jsonb NOT NULL,
  at         timestamptz NOT NULL,
  PRIMARY KEY (org_id, action_key)
);

-- One bank line and its category in the books. The worker's own answer (proposed) stays beside the person's (settled), so the
-- share it got right can be counted and nobody can improve it afterwards.
CREATE TABLE IF NOT EXISTS bank_lines (
  org_id      text NOT NULL,
  line_id     text NOT NULL,
  seq         bigint GENERATED ALWAYS AS IDENTITY,
  line_at     timestamptz NOT NULL,
  payee       text NOT NULL,
  direction   text NOT NULL CHECK (direction IN ('debit', 'credit')),
  amount_pkr  bigint NOT NULL CHECK (amount_pkr >= 0),
  summary     text NOT NULL,
  proposed    text,
  sure        boolean NOT NULL,
  because     text NOT NULL,
  verifier    text NOT NULL,                -- 'pass', or why not
  rung        integer NOT NULL,             -- where the worker stood when it proposed
  state       text NOT NULL CHECK (state IN ('watched', 'waits', 'filed')),
  category    text,
  filed_by    text,                         -- a person, or 'worker'
  filed_at    timestamptz,
  look        boolean NOT NULL DEFAULT false, -- a person looks at this one afterwards
  task_id     text,
  asked_at    timestamptz,
  settled_by  text,                         -- the person whose answer this is: never the worker
  settled_at  timestamptz,
  seen_at     timestamptz NOT NULL,
  PRIMARY KEY (org_id, line_id),
  CHECK (state <> 'filed' OR (category IS NOT NULL AND filed_by IS NOT NULL AND filed_at IS NOT NULL)),
  CHECK (settled_by IS DISTINCT FROM 'worker'),
  CHECK (filed_by <> 'worker' OR (proposed IS NOT NULL AND sure AND verifier = 'pass'))
);
CREATE INDEX IF NOT EXISTS bank_lines_payee ON bank_lines (org_id, payee, direction, seq);
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['autonomy_moves', 'own_receipts', 'bank_lines'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS tenant ON %I', t);
    EXECUTE format('CREATE POLICY tenant ON %I USING (org_id = current_setting(''app.company_id'', true)) WITH CHECK (org_id = current_setting(''app.company_id'', true))', t);
    EXECUTE format('GRANT SELECT, INSERT ON %I TO ledger_app', t);
  END LOOP;
END $$;
GRANT UPDATE (state, category, filed_by, filed_at, look, task_id, asked_at, settled_by, settled_at) ON bank_lines TO ledger_app;
