-- Read-only ownership regression checks, executed successfully in migration
-- 20261231032654_2da9f429-54ec-48e1-b28a-d99dde898432.sql.
-- Run with a database administrator role in a transaction; no users or rows are created.
-- Uses existing profile identity only inside the database and emits no private records.
BEGIN;
DO $isolation$
DECLARE
  t text;
  original_role text := current_user;
  original_claims text := current_setting('request.jwt.claims', true);
  original_sub text := current_setting('request.jwt.claim.sub', true);
  owner_id uuid;
  outsider_id uuid := gen_random_uuid();
  expected_counts jsonb := '{}'::jsonb;
  expected bigint;
  actual bigint;
BEGIN
  SELECT user_id INTO owner_id FROM public.kommenszlapf_profiles ORDER BY user_id LIMIT 1;
  IF owner_id IS NULL THEN RAISE EXCEPTION 'Isolation check needs an existing profile'; END IF;
  IF EXISTS (SELECT 1 FROM public.kommenszlapf_profiles WHERE user_id=outsider_id) THEN RAISE EXCEPTION 'Outsider identity collision'; END IF;
  FOREACH t IN ARRAY ARRAY['kommenszlapf_profiles','kommenszlapf_sync_requests','kommenszlapf_user_data','noventrum_state','taskburst_reminders','taskburst_notifications','taskburst_push_devices','taskburst_push_queue','taskburst_user_data','taskburst_sync_requests'] LOOP
    EXECUTE format('SELECT count(*) FROM public.%I WHERE user_id = $1', t) INTO expected USING owner_id;
    expected_counts := expected_counts || jsonb_build_object(t, expected);
  END LOOP;
  PERFORM set_config('request.jwt.claims', jsonb_build_object('sub',owner_id,'role','authenticated')::text,true);
  PERFORM set_config('request.jwt.claim.sub',owner_id::text,true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  FOREACH t IN ARRAY ARRAY['kommenszlapf_profiles','kommenszlapf_sync_requests','kommenszlapf_user_data','noventrum_state','taskburst_reminders','taskburst_notifications','taskburst_push_devices','taskburst_push_queue','taskburst_user_data','taskburst_sync_requests'] LOOP
    EXECUTE format('SELECT count(*) FROM public.%I', t) INTO actual;
    IF actual IS DISTINCT FROM (expected_counts->>t)::bigint THEN RAISE EXCEPTION 'Owner read isolation failed for %',t; END IF;
    EXECUTE format('SELECT count(*) FROM public.%I WHERE user_id <> $1', t) INTO actual USING owner_id;
    IF actual <> 0 THEN RAISE EXCEPTION 'Cross-owner read leaked rows for %',t; END IF;
  END LOOP;
  PERFORM set_config('request.jwt.claims', jsonb_build_object('sub',outsider_id,'role','authenticated')::text,true);
  PERFORM set_config('request.jwt.claim.sub',outsider_id::text,true);
  FOREACH t IN ARRAY ARRAY['kommenszlapf_profiles','kommenszlapf_sync_requests','kommenszlapf_user_data','noventrum_state','taskburst_reminders','taskburst_notifications','taskburst_push_devices','taskburst_push_queue','taskburst_user_data','taskburst_sync_requests'] LOOP
    EXECUTE format('SELECT count(*) FROM public.%I', t) INTO actual;
    IF actual <> 0 THEN RAISE EXCEPTION 'Unrelated identity read leaked rows for %',t; END IF;
  END LOOP;
  EXECUTE format('SET LOCAL ROLE %I', original_role);
  PERFORM set_config('request.jwt.claims','{"role":"anon"}',true);
  PERFORM set_config('request.jwt.claim.sub','',true);
  EXECUTE 'SET LOCAL ROLE anon';
  FOREACH t IN ARRAY ARRAY['kommenszlapf_profiles','kommenszlapf_sync_requests','kommenszlapf_user_data','noventrum_state','taskburst_reminders','taskburst_notifications','taskburst_push_devices','taskburst_push_queue','taskburst_user_data','taskburst_sync_requests'] LOOP
    BEGIN
      EXECUTE format('SELECT count(*) FROM public.%I', t) INTO actual;
      RAISE EXCEPTION 'Anonymous read unexpectedly permitted for %',t;
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
  END LOOP;
  EXECUTE format('SET LOCAL ROLE %I', original_role);
  PERFORM set_config('request.jwt.claims',COALESCE(original_claims,''),true);
  PERFORM set_config('request.jwt.claim.sub',COALESCE(original_sub,''),true);
END $isolation$;
ROLLBACK;
