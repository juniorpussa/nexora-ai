-- Applied in production 2027-01-01; all 32 existing scheduled-post records preserved.
-- Support per-owner filtering and the foreign key without changing access or rows.
BEGIN;
SET LOCAL lock_timeout = '2s';
SET LOCAL statement_timeout = '10s';
CREATE INDEX IF NOT EXISTS scheduled_posts_user_id_idx ON public.scheduled_posts USING btree (user_id);
DO $verify$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_index i WHERE i.indrelid='public.scheduled_posts'::regclass AND i.indexrelid='public.scheduled_posts_user_id_idx'::regclass AND i.indisvalid AND i.indisready AND i.indnkeyatts=1 AND i.indpred IS NULL AND pg_get_indexdef(i.indexrelid,1,true)='user_id') THEN
  RAISE EXCEPTION 'Expected index absent or invalid';
 END IF;
END $verify$;
COMMIT;
