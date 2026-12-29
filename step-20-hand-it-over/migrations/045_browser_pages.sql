-- Step 9 of Part III: every page a browser run opened, in order, as host and path only. The count is the run's page limit, and
-- it stays with the run, so a restart doesn't start it again.
ALTER TABLE browser_runs ADD COLUMN IF NOT EXISTS pages jsonb NOT NULL DEFAULT '[]';
ALTER TABLE browser_runs DROP CONSTRAINT IF EXISTS browser_runs_pages_plain;
ALTER TABLE browser_runs ADD CONSTRAINT browser_runs_pages_plain CHECK (jsonb_typeof(pages) = 'array' AND pages::text !~ '[?#]');
GRANT UPDATE (pages) ON browser_runs TO ledger_app;
