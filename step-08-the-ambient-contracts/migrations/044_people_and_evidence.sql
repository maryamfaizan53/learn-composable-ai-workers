-- Step 8 of Part III: people. Whom the worker may reach and how (their contact contract, a new row for each version), who said
-- stop, every message to a person (written before it is sent), the single-use link a request for approval carries, each
-- person's passkeys, and the signed evidence of every approval. Numbers and addresses stay where they were (whatsapp_links,
-- worker_principals): none is copied here.
CREATE TABLE IF NOT EXISTS contact_contracts (
  org_id    text NOT NULL,
  seq       bigint GENERATED ALWAYS AS IDENTITY,
  contract  jsonb NOT NULL,
  loaded_at timestamptz NOT NULL,
  PRIMARY KEY (org_id, seq)
);
CREATE TABLE IF NOT EXISTS contact_opt_outs (
  org_id   text NOT NULL,
  seq      bigint GENERATED ALWAYS AS IDENTITY,
  user_id  text NOT NULL,
  channel  text NOT NULL CHECK (channel IN ('whatsapp', 'email')),
  out      boolean NOT NULL,                     -- the last row counts
  how      text NOT NULL,
  at       timestamptz NOT NULL,
  PRIMARY KEY (org_id, seq)
);
CREATE TABLE IF NOT EXISTS person_messages (
  org_id      text NOT NULL,
  id          text NOT NULL,
  message_key text NOT NULL,                     -- one message once, whoever asks again
  user_id     text NOT NULL,
  intent      text NOT NULL CHECK (intent IN ('INFORM', 'COLLECT', 'AUTHORIZE', 'ESCALATE', 'RESULT')),
  data_class  text NOT NULL,
  duty        text NOT NULL,
  task_id     text,
  revision    integer,
  body        text NOT NULL,
  channel     text,                              -- the one it went by
  tried       jsonb NOT NULL DEFAULT '[]',       -- each channel, and how it ended
  status      text NOT NULL DEFAULT 'writing' CHECK (status IN ('writing', 'sent', 'unknown', 'failed')),
  provider_id text,
  at          timestamptz NOT NULL,
  answer      text,                              -- data, never an approval
  answered_at timestamptz,
  seq         bigint GENERATED ALWAYS AS IDENTITY,
  PRIMARY KEY (org_id, id),
  UNIQUE (org_id, message_key)
);
CREATE TABLE IF NOT EXISTS approval_links (
  org_id     text NOT NULL,
  token_hash text NOT NULL,                      -- the link's SHA-256: the link itself is never stored
  user_id    text NOT NULL,
  task_id    text NOT NULL,
  revision   integer NOT NULL,
  made_at    timestamptz NOT NULL,
  expires_at timestamptz NOT NULL,
  used_at    timestamptz,
  PRIMARY KEY (org_id, token_hash),
  CHECK (expires_at > made_at)
);
CREATE TABLE IF NOT EXISTS passkeys (
  org_id        text NOT NULL,
  credential_id text NOT NULL,
  user_id       text NOT NULL,
  public_key    text NOT NULL,                   -- base64url: a public key, not a secret
  counter       bigint NOT NULL,
  added_at      timestamptz NOT NULL,
  removed_at    timestamptz,
  PRIMARY KEY (org_id, credential_id)
);
CREATE TABLE IF NOT EXISTS passkey_challenges (
  org_id     text NOT NULL,
  challenge  text NOT NULL,
  user_id    text NOT NULL,
  about      text NOT NULL,                      -- 'add', or the hashes it approves
  expires_at timestamptz NOT NULL,
  used_at    timestamptz,
  PRIMARY KEY (org_id, challenge)
);
CREATE TABLE IF NOT EXISTS approval_evidence (
  org_id      text NOT NULL,
  approval_id text NOT NULL,
  nonce       text NOT NULL,
  claims      jsonb NOT NULL,
  signature   text NOT NULL,
  seq         bigint GENERATED ALWAYS AS IDENTITY,
  PRIMARY KEY (org_id, approval_id),             -- one approval, one proof
  UNIQUE (org_id, nonce),
  FOREIGN KEY (org_id, approval_id) REFERENCES approvals (org_id, id)
);

DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['contact_contracts', 'contact_opt_outs', 'person_messages', 'approval_links', 'passkeys', 'passkey_challenges', 'approval_evidence'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS tenant ON %I', t);
    EXECUTE format($p$CREATE POLICY tenant ON %I USING (org_id = current_setting('app.company_id', true)) WITH CHECK (org_id = current_setting('app.company_id', true))$p$, t);
  END LOOP;
END $$;
GRANT SELECT ON contact_contracts TO ledger_app;     -- the worker can't add a person, or more rights for one
GRANT SELECT, INSERT ON contact_opt_outs, person_messages, approval_links, passkeys, passkey_challenges, approval_evidence TO ledger_app;
GRANT UPDATE (channel, tried, status, provider_id, answer, answered_at) ON person_messages TO ledger_app;
GRANT UPDATE (used_at) ON approval_links, passkey_challenges TO ledger_app;
GRANT UPDATE (counter, removed_at) ON passkeys TO ledger_app;

-- Why an entry of the inbox did or didn't interrupt, decided by code when it was made.
ALTER TABLE inbox_entries ADD COLUMN IF NOT EXISTS why text;
