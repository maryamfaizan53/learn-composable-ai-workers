-- Step 19 of Part III: money. Test mode only. Who may be paid, what is staged, what a person signed, the switch, what Ledger Desk is
-- owed, and every event the provider signed. No card or account number has a place here: only the provider's own tokens.
CREATE TABLE IF NOT EXISTS pay_switch_moves (
  org_id      text NOT NULL,
  id          text NOT NULL,
  seq         bigint GENERATED ALWAYS AS IDENTITY,
  to_state    text NOT NULL CHECK (to_state IN ('on', 'off')),
  moved_by    text NOT NULL,
  approval_id text NOT NULL,               -- her signed yes: there is no other way to move it
  at          timestamptz NOT NULL,
  PRIMARY KEY (org_id, id),
  UNIQUE (org_id, approval_id),
  FOREIGN KEY (org_id, approval_id) REFERENCES approvals (org_id, id)
);
-- How a supplier is paid. A person writes a version; nothing changes one.
CREATE TABLE IF NOT EXISTS payees (
  org_id   text NOT NULL,
  supplier text NOT NULL,
  version  integer NOT NULL CHECK (version >= 1),
  token    text NOT NULL CHECK (token ~ '^payee_test_[A-Za-z0-9_]+$'),
  set_by   text NOT NULL CHECK (set_by !~ '^(worker|system|partner|buyer):'),
  at       timestamptz NOT NULL,
  PRIMARY KEY (org_id, supplier, version)
);
CREATE TABLE IF NOT EXISTS payment_mandates (
  org_id      text NOT NULL,
  id          text NOT NULL,
  seq         bigint GENERATED ALWAYS AS IDENTITY,
  kind        text NOT NULL CHECK (kind IN ('closed', 'open')),
  says        jsonb NOT NULL,              -- exactly what she signed
  signed_by   text NOT NULL,
  approval_id text NOT NULL,
  at          timestamptz NOT NULL,
  ended_at    timestamptz,
  ended_why   text,
  PRIMARY KEY (org_id, id),
  UNIQUE (org_id, approval_id),
  FOREIGN KEY (org_id, approval_id) REFERENCES approvals (org_id, id),
  CHECK ((ended_at IS NULL) = (ended_why IS NULL))
);
CREATE TABLE IF NOT EXISTS supplier_payments (
  org_id        text NOT NULL,
  id            text NOT NULL,
  seq           bigint GENERATED ALWAYS AS IDENTITY,
  invoice       text NOT NULL,
  supplier      text NOT NULL,
  amount_pkr    bigint NOT NULL CHECK (amount_pkr > 0),
  payee_version integer NOT NULL,
  pay_on        date NOT NULL,
  revision      integer NOT NULL CHECK (revision >= 1),
  hash          text NOT NULL,
  from_action   text NOT NULL,             -- the approved change of date behind it
  task_id       text NOT NULL,
  state         text NOT NULL DEFAULT 'staged' CHECK (state IN ('staged', 'paying', 'unknown', 'sent', 'moved', 'failed', 'void', 'missed')),
  mandate_id    text,
  provider_id   text,
  left_pkr      bigint,                    -- what stayed, when it was paid
  paid_at       timestamptz,
  settled_at    timestamptz,
  note          text,
  at            timestamptz NOT NULL,
  PRIMARY KEY (org_id, id),
  UNIQUE (org_id, invoice, supplier),      -- one bill is one payment, whoever asks
  FOREIGN KEY (org_id, mandate_id) REFERENCES payment_mandates (org_id, id),
  CHECK (state NOT IN ('paying', 'unknown', 'sent', 'moved') OR (mandate_id IS NOT NULL AND paid_at IS NOT NULL))
);
CREATE TABLE IF NOT EXISTS desk_invoices (
  org_id      text NOT NULL,
  id          text NOT NULL,
  task_id     text NOT NULL,               -- the close that the accountant accepted
  accepted_by text NOT NULL,
  amount_pkr  bigint NOT NULL CHECK (amount_pkr > 0),
  issued_on   date NOT NULL,
  due_on      date NOT NULL,
  state       text NOT NULL DEFAULT 'open' CHECK (state IN ('open', 'paid')),
  paid_pkr    bigint,
  provider_id text,
  paid_at     timestamptz,
  at          timestamptz NOT NULL,
  PRIMARY KEY (org_id, id),
  UNIQUE (org_id, task_id),
  CHECK ((state = 'paid') = (paid_at IS NOT NULL AND provider_id IS NOT NULL AND paid_pkr IS NOT NULL))
);
CREATE TABLE IF NOT EXISTS checkouts (
  org_id      text NOT NULL,
  id          text NOT NULL,
  seq         bigint GENERATED ALWAYS AS IDENTITY,
  buyer       text NOT NULL,
  request_key text NOT NULL,               -- the buyer's Idempotency-Key
  invoice_id  text NOT NULL,
  state       text NOT NULL DEFAULT 'ready' CHECK (state IN ('ready', 'charging', 'completed', 'canceled')),
  amount_pkr  bigint,                      -- fixed at the moment it is completed, never before
  provider_id text,
  at          timestamptz NOT NULL,
  ended_at    timestamptz,
  PRIMARY KEY (org_id, id),
  UNIQUE (org_id, buyer, request_key),
  FOREIGN KEY (org_id, invoice_id) REFERENCES desk_invoices (org_id, id)
);
CREATE UNIQUE INDEX IF NOT EXISTS checkouts_one_charge ON checkouts (org_id, invoice_id) WHERE state IN ('charging', 'completed');
CREATE TABLE IF NOT EXISTS provider_events (
  org_id     text NOT NULL,
  id         text NOT NULL,
  seq        bigint GENERATED ALWAYS AS IDENTITY,
  type       text NOT NULL,
  move       jsonb NOT NULL,
  at         timestamptz NOT NULL,
  taken_at   timestamptz NOT NULL,
  applied_at timestamptz,
  outcome    text,
  PRIMARY KEY (org_id, id)
);
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['pay_switch_moves', 'payees', 'payment_mandates', 'supplier_payments', 'desk_invoices', 'checkouts', 'provider_events'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS tenant ON %I', t);
    EXECUTE format('CREATE POLICY tenant ON %I USING (org_id = current_setting(''app.company_id'', true)) WITH CHECK (org_id = current_setting(''app.company_id'', true))', t);
    EXECUTE format('GRANT SELECT, INSERT ON %I TO ledger_app', t);
  END LOOP;
END $$;
GRANT UPDATE (ended_at, ended_why) ON payment_mandates TO ledger_app;
GRANT UPDATE (amount_pkr, payee_version, pay_on, revision, hash, from_action, task_id, state, mandate_id, provider_id, left_pkr, paid_at, settled_at, note) ON supplier_payments TO ledger_app;
GRANT UPDATE (state, paid_pkr, provider_id, paid_at) ON desk_invoices TO ledger_app;
GRANT UPDATE (state, amount_pkr, provider_id, ended_at) ON checkouts TO ledger_app;
GRANT UPDATE (applied_at, outcome, taken_at) ON provider_events TO ledger_app;
