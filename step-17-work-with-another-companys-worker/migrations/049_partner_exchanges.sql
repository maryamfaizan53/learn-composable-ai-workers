-- Step 17 of Part III: what one company's worker and another company's agent said to each other, over A2A.
-- One row is one exchange. direction 'out': we asked. It is written, with its message ID, before anything is sent, so a lost reply is
-- followed up with the same message and never with a second one. 'in': they asked. Its message ID is theirs, and it is taken once.
-- `said` and `reply` hold only fields the partner contract and our own schemas know: never a partner's free text.
CREATE TABLE IF NOT EXISTS partner_exchanges (
  org_id      text NOT NULL,
  id          text NOT NULL,
  seq         bigint GENERATED ALWAYS AS IDENTITY,
  direction   text NOT NULL CHECK (direction IN ('out', 'in')),
  partner     text NOT NULL,
  skill       text NOT NULL,
  message_id  text NOT NULL,
  task_id     text,                       -- our own task, for an exchange we began
  revision    integer,
  a2a_task_id text,
  context_id  text,
  state       text NOT NULL,
  said        jsonb NOT NULL,
  reply       jsonb,
  reason      text,
  answer_key  text,                       -- the approved action that answered their question, written before it is sent
  answer      jsonb,
  deadline    timestamptz,
  at          timestamptz NOT NULL,
  updated_at  timestamptz NOT NULL,
  PRIMARY KEY (org_id, id),
  UNIQUE (org_id, direction, partner, message_id),
  CHECK (direction = 'in' OR (task_id IS NOT NULL AND revision IS NOT NULL AND deadline IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS partner_exchanges_task ON partner_exchanges (org_id, task_id, seq);
ALTER TABLE partner_exchanges ENABLE ROW LEVEL SECURITY;
ALTER TABLE partner_exchanges FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant ON partner_exchanges;
CREATE POLICY tenant ON partner_exchanges USING (org_id = current_setting('app.company_id', true)) WITH CHECK (org_id = current_setting('app.company_id', true));
GRANT SELECT, INSERT ON partner_exchanges TO ledger_app;
GRANT UPDATE (a2a_task_id, context_id, state, reply, reason, answer_key, answer, updated_at) ON partner_exchanges TO ledger_app;
