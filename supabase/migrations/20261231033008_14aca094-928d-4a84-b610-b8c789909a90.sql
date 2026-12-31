SET LOCAL lock_timeout = '5s';
DO $check$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.kommenszlapf_user_data'::regclass AND conname='kommenszlapf_user_data_user_id_app_key_key' AND contype='u' AND convalidated) THEN
    RAISE EXCEPTION 'Required unique constraint is missing';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conindid='public.kommenszlapf_user_data_uniq'::regclass) THEN
    RAISE EXCEPTION 'Redundant index unexpectedly owns a constraint';
  END IF;
END $check$;
DROP INDEX public.kommenszlapf_user_data_uniq;