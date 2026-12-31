SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';
LOCK TABLE public.kommenszlapf_profiles, public.kommenszlapf_sync_requests, public.kommenszlapf_user_data, public.noventrum_state, public.taskburst_reminders, public.taskburst_notifications, public.taskburst_push_devices, public.taskburst_push_queue IN SHARE ROW EXCLUSIVE MODE;
DO $preserve$
DECLARE t text; signatures jsonb := '{}'::jsonb; sig text;
BEGIN
  FOREACH t IN ARRAY ARRAY['kommenszlapf_profiles','kommenszlapf_sync_requests','kommenszlapf_user_data','noventrum_state','taskburst_reminders','taskburst_notifications','taskburst_push_devices','taskburst_push_queue'] LOOP
    EXECUTE format('SELECT md5(COALESCE(string_agg(to_jsonb(r)::text, '''' ORDER BY to_jsonb(r)::text), '''')) FROM public.%I r', t) INTO sig;
    signatures := signatures || jsonb_build_object(t, sig);
  END LOOP;
  PERFORM set_config('kommenszlapf.organisation_signatures', signatures::text, true);
END $preserve$;

REVOKE ALL PRIVILEGES ON TABLE public.kommenszlapf_profiles, public.kommenszlapf_sync_requests, public.kommenszlapf_user_data, public.noventrum_state, public.taskburst_reminders, public.taskburst_notifications, public.taskburst_push_devices, public.taskburst_push_queue FROM anon;
REVOKE TRUNCATE, REFERENCES, TRIGGER ON TABLE public.kommenszlapf_profiles, public.kommenszlapf_sync_requests, public.kommenszlapf_user_data, public.noventrum_state FROM authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.taskburst_reminders, public.taskburst_push_devices TO authenticated;
GRANT SELECT, UPDATE ON TABLE public.taskburst_notifications TO authenticated;
GRANT SELECT ON TABLE public.taskburst_push_queue TO authenticated;

ALTER TABLE public.kommenszlapf_sync_requests ADD CONSTRAINT kommenszlapf_sync_requests_account_fkey FOREIGN KEY (user_id) REFERENCES public.kommenszlapf_profiles(user_id) ON UPDATE NO ACTION ON DELETE NO ACTION;
ALTER TABLE public.kommenszlapf_user_data ADD CONSTRAINT kommenszlapf_user_data_account_fkey FOREIGN KEY (user_id) REFERENCES public.kommenszlapf_profiles(user_id) ON UPDATE NO ACTION ON DELETE NO ACTION;
ALTER TABLE public.noventrum_state ADD CONSTRAINT noventrum_state_account_fkey FOREIGN KEY (user_id) REFERENCES public.kommenszlapf_profiles(user_id) ON UPDATE NO ACTION ON DELETE NO ACTION;
ALTER TABLE public.taskburst_reminders ADD CONSTRAINT taskburst_reminders_account_fkey FOREIGN KEY (user_id) REFERENCES public.kommenszlapf_profiles(user_id) ON UPDATE NO ACTION ON DELETE NO ACTION;
ALTER TABLE public.taskburst_notifications ADD CONSTRAINT taskburst_notifications_account_fkey FOREIGN KEY (user_id) REFERENCES public.kommenszlapf_profiles(user_id) ON UPDATE NO ACTION ON DELETE NO ACTION;
ALTER TABLE public.taskburst_push_devices ADD CONSTRAINT taskburst_push_devices_account_fkey FOREIGN KEY (user_id) REFERENCES public.kommenszlapf_profiles(user_id) ON UPDATE NO ACTION ON DELETE NO ACTION;
ALTER TABLE public.taskburst_push_queue ADD CONSTRAINT taskburst_push_queue_account_fkey FOREIGN KEY (user_id) REFERENCES public.kommenszlapf_profiles(user_id) ON UPDATE NO ACTION ON DELETE NO ACTION;

ALTER POLICY "Users view own profile" ON public.kommenszlapf_profiles USING ((SELECT auth.uid()) = user_id);
ALTER POLICY "Users insert own profile" ON public.kommenszlapf_profiles WITH CHECK ((SELECT auth.uid()) = user_id);
ALTER POLICY "Users update own profile" ON public.kommenszlapf_profiles USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
ALTER POLICY "Users delete own profile" ON public.kommenszlapf_profiles USING ((SELECT auth.uid()) = user_id);
ALTER POLICY "Users view own data" ON public.kommenszlapf_user_data USING ((SELECT auth.uid()) = user_id);
ALTER POLICY "Users insert own data" ON public.kommenszlapf_user_data WITH CHECK ((SELECT auth.uid()) = user_id);
ALTER POLICY "Users update own data" ON public.kommenszlapf_user_data USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
ALTER POLICY "Users delete own data" ON public.kommenszlapf_user_data USING ((SELECT auth.uid()) = user_id);
ALTER POLICY "Users view own sync requests" ON public.kommenszlapf_sync_requests USING ((SELECT auth.uid()) = user_id);
ALTER POLICY "Users create own sync requests" ON public.kommenszlapf_sync_requests WITH CHECK ((SELECT auth.uid()) = user_id);
ALTER POLICY "Users delete own sync requests" ON public.kommenszlapf_sync_requests USING ((SELECT auth.uid()) = user_id);
ALTER POLICY "own state" ON public.noventrum_state USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
ALTER POLICY "Own reminders" ON public.taskburst_reminders USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
ALTER POLICY "Own notification devices" ON public.taskburst_push_devices USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
ALTER POLICY "View own pending alerts" ON public.taskburst_push_queue USING ((SELECT auth.uid()) = user_id);

CREATE VIEW public.taskburst_user_data WITH (security_invoker = true) AS
SELECT id, user_id, app, key, value, updated_at, created_at, rev, deleted, device_id, change_id, client_ts
FROM public.kommenszlapf_user_data WHERE app = 'taskburst'
WITH CASCADED CHECK OPTION;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.taskburst_user_data TO authenticated;
GRANT ALL ON public.taskburst_user_data TO service_role;
REVOKE ALL ON public.taskburst_user_data FROM anon;
CREATE VIEW public.taskburst_sync_requests WITH (security_invoker = true) AS
SELECT id, user_id, app, device_id, request_id, created_at
FROM public.kommenszlapf_sync_requests WHERE app = 'taskburst'
WITH CASCADED CHECK OPTION;
GRANT SELECT, INSERT, DELETE ON public.taskburst_sync_requests TO authenticated;
GRANT ALL ON public.taskburst_sync_requests TO service_role;
REVOKE ALL ON public.taskburst_sync_requests FROM anon;

COMMENT ON TABLE public.kommenszlapf_profiles IS 'Unified Kommenszlapf account profile shared by all apps. user_id is the canonical Supabase Auth account identity; id is the profile record identity. Private owner-only access. No application payloads or roles belong here.';
COMMENT ON COLUMN public.kommenszlapf_profiles.user_id IS 'Canonical unified account identity; matches auth.users.id. All application owner fields reference this unique value, not profiles.id.';
COMMENT ON TABLE public.kommenszlapf_user_data IS 'Legacy shared per-app sync backing store. Each row is scoped by user_id AND app. Existing RPCs remain compatible. Prefer app-specific interfaces for new integrations; do not relocate records without coordinating all writers.';
COMMENT ON COLUMN public.kommenszlapf_user_data.app IS 'Application namespace. Existing Taskburst records use taskburst; do not change this namespace during a compatibility rollout.';
COMMENT ON TABLE public.kommenszlapf_sync_requests IS 'Legacy shared sync request metadata scoped by unified user_id and application namespace. No changes to existing sync RPC contracts.';
COMMENT ON TABLE public.noventrum_state IS 'NOVENTRUM ONLY: one private JSON state per unified Kommenszlapf user_id. Existing Noventrum sync reads and writes this table only; user-entered finance data is retained without transformation.';
COMMENT ON COLUMN public.noventrum_state.data IS 'Noventrum user-entered state, including finance records and settings. Do not place Taskburst payloads or re-fetchable market history here.';
COMMENT ON TABLE public.taskburst_reminders IS 'TASKBURST ONLY: user-owned reminders. user_id references the unified Kommenszlapf account. Owner CRUD; background services retain existing privileges.';
COMMENT ON TABLE public.taskburst_notifications IS 'TASKBURST ONLY: generated notifications. Owner can read and update their notifications; creation and removal remain service-managed.';
COMMENT ON TABLE public.taskburst_push_devices IS 'TASKBURST ONLY: private push-device registrations and preferences. Owner CRUD; tokens must never be exposed to another user or to anonymous callers.';
COMMENT ON TABLE public.taskburst_push_queue IS 'TASKBURST ONLY: private pending push delivery queue. Owner read-only; delivery mutations remain service-managed.';
COMMENT ON VIEW public.taskburst_user_data IS 'TASKBURST ONLY compatibility interface, not a copied table. Filters app=taskburst; security_invoker preserves underlying owner RLS. Inserts must supply app=taskburst. Existing shared sync RPCs and backing rows are unchanged.';
COMMENT ON VIEW public.taskburst_sync_requests IS 'TASKBURST ONLY compatibility interface for shared sync request metadata. Filters app=taskburst; security_invoker preserves owner RLS. Inserts must supply app=taskburst.';

DO $verify$
DECLARE t text; before_signatures jsonb := current_setting('kommenszlapf.organisation_signatures')::jsonb; sig text;
BEGIN
  FOREACH t IN ARRAY ARRAY['kommenszlapf_profiles','kommenszlapf_sync_requests','kommenszlapf_user_data','noventrum_state','taskburst_reminders','taskburst_notifications','taskburst_push_devices','taskburst_push_queue'] LOOP
    EXECUTE format('SELECT md5(COALESCE(string_agg(to_jsonb(r)::text, '''' ORDER BY to_jsonb(r)::text), '''')) FROM public.%I r', t) INTO sig;
    IF sig IS DISTINCT FROM before_signatures->>t THEN RAISE EXCEPTION 'Data-preservation verification failed for %', t; END IF;
  END LOOP;
END $verify$;