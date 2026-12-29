-- Step 10 of Part III: memory released in versions. A set is a list of record IDs and versions, never their text, so a record
-- she deletes is gone from every set, old or new. Sets are only ever added: the live one is the highest version, and going
-- back is a new version that repeats an old list.
CREATE TABLE IF NOT EXISTS memory_sets (
  org_id        text NOT NULL,
  name          text NOT NULL DEFAULT 'owner-memory' CHECK (name = 'owner-memory'),
  version       integer NOT NULL CHECK (version > 0),
  records       jsonb NOT NULL CHECK (jsonb_typeof(records) = 'array'),
  released_by   text NOT NULL,
  released_at   timestamptz NOT NULL,
  why           text NOT NULL CHECK (char_length(why) BETWEEN 1 AND 300),
  restores      integer,
  PRIMARY KEY (org_id, name, version)
);
ALTER TABLE memory_sets ENABLE ROW LEVEL SECURITY;
ALTER TABLE memory_sets FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant ON memory_sets;
CREATE POLICY tenant ON memory_sets USING (org_id = current_setting('app.company_id', true)) WITH CHECK (org_id = current_setting('app.company_id', true));
GRANT SELECT, INSERT ON memory_sets TO ledger_app;

-- Each yes is a version of the correction, and each yes and end is a line of its history. The history goes with the row.
ALTER TABLE corrections ADD COLUMN IF NOT EXISTS version integer NOT NULL DEFAULT 1 CHECK (version > 0);
ALTER TABLE corrections ADD COLUMN IF NOT EXISTS history jsonb NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(history) = 'array');
GRANT UPDATE (version, history) ON corrections TO ledger_app;

-- What was confirmed before this step stays in force: it gets its history, and is released as each company's version 1. A role
-- that row-level security hides rows from would do that silently for nobody, so it stops here instead.
DO $$ BEGIN
  IF row_security_active('corrections') OR row_security_active('memory') THEN RAISE EXCEPTION 'run this migration as a role that sees every company''s rows'; END IF;
END $$;
UPDATE corrections SET history = jsonb_build_array(jsonb_build_object('version', 1, 'what', 'approved', 'by', user_id, 'at', to_char(confirmed_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')))
  WHERE status = 'active' AND history = '[]'::jsonb;
INSERT INTO memory_sets (org_id, version, records, released_by, released_at, why)
  SELECT org_id, 1, jsonb_agg(jsonb_build_object('id', id, 'version', version) ORDER BY id), 'system', clock_timestamp(), 'what the owners had confirmed before memory was released in versions'
  FROM (SELECT org_id, id, version FROM corrections WHERE status = 'active'
        UNION ALL SELECT company_id, id, max(version) FROM memory WHERE status = 'active' GROUP BY company_id, id) x
  GROUP BY org_id
  ON CONFLICT DO NOTHING;
