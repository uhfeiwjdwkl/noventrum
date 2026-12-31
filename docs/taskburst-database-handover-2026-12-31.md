# Kommenszlapf / Noventrum / Taskburst database handover

Date: 31 December 2026 (UTC)
Status: Three non-destructive database migrations applied successfully to the existing connected Supabase database. No application records were copied, moved, deleted, or transformed by these migrations. No secrets or user-record exports are included in this document.

## 1. Structure and ownership

All objects remain in `public`. No schema or existing table was renamed. The unified login remains Supabase Auth; the shared application profile is `kommenszlapf_profiles`.

| Area | Object | Storage and purpose |
| --- | --- | --- |
| Unified account | `kommenszlapf_profiles` | Existing physical table: shared username/email profile for each authenticated account. |
| Noventrum only | `noventrum_state` | Existing physical table: one private JSON finance state per account. No change to its payload format. |
| Taskburst only | `taskburst_reminders` | Existing physical table: reminders. |
| Taskburst only | `taskburst_notifications` | Existing physical table: generated notifications. |
| Taskburst only | `taskburst_push_devices` | Existing physical table: private device registrations, tokens, and preferences. |
| Taskburst only | `taskburst_push_queue` | Existing physical table: delivery queue. |
| Taskburst compatibility | `taskburst_user_data` | NEW ordinary view over `kommenszlapf_user_data`, filtered to `app = 'taskburst'`. Not a separate physical copy. |
| Taskburst compatibility | `taskburst_sync_requests` | NEW ordinary view over `kommenszlapf_sync_requests`, filtered to `app = 'taskburst'`. Not a separate physical copy. |
| Legacy shared sync | `kommenszlapf_user_data` | Existing physical backing table used by shared sync RPCs. All 35 existing rows were in the Taskburst namespace at inspection. Retained for compatibility. |
| Legacy shared sync | `kommenszlapf_sync_requests` | Existing physical sync-request metadata backing table; retained for compatibility. |

**Canonical identity:** application `user_id` values match `kommenszlapf_profiles.user_id`, which matches `auth.users.id`. Do not use `kommenszlapf_profiles.id`: that is the profile row's separate primary key.

```text
Supabase Auth account identity
    |
    +-- kommenszlapf_profiles.user_id (unified profile)
          |
          +-- noventrum_state.user_id
          +-- taskburst_reminders.user_id
          +-- taskburst_notifications.user_id
          +-- taskburst_push_devices.user_id
          +-- taskburst_push_queue.user_id
          +-- kommenszlapf_user_data.user_id
          |      +-- taskburst_user_data view (app = taskburst)
          +-- kommenszlapf_sync_requests.user_id
                 +-- taskburst_sync_requests view (app = taskburst)
```

## 2. New account relationships

Seven validated foreign keys now reference `public.kommenszlapf_profiles(user_id)`:

| Source table | New constraint |
| --- | --- |
| `kommenszlapf_sync_requests` | `kommenszlapf_sync_requests_account_fkey` |
| `kommenszlapf_user_data` | `kommenszlapf_user_data_account_fkey` |
| `noventrum_state` | `noventrum_state_account_fkey` |
| `taskburst_reminders` | `taskburst_reminders_account_fkey` |
| `taskburst_notifications` | `taskburst_notifications_account_fkey` |
| `taskburst_push_devices` | `taskburst_push_devices_account_fkey` |
| `taskburst_push_queue` | `taskburst_push_queue_account_fkey` |

All use the existing `user_id` column with `ON UPDATE NO ACTION` and `ON DELETE NO ACTION`. No new columns or cascading deletion rules were added. Existing indexes beginning with `user_id` cover all seven referencing columns, so no extra ownership indexes were needed.

Before adding these links, queries confirmed there were no missing profiles for existing application or shared-sync rows. Each constraint was created validated, not left `NOT VALID`.

**Developer impact:** a profile must exist before app data is written. The existing signup trigger already creates profiles and was not changed. Direct deletion or reassignment of a profile identity while linked data remains will now fail with a foreign-key error, rather than orphaning the data. Handle this visibly; do not silently delete child records to make the request succeed.

**Important limit:** existing references to `auth.users` with cascading deletion remain unchanged. This change does not disable existing explicit account-deletion flows, cleanup functions, or retention behavior. Test those flows separately with disposable accounts and an agreed deletion policy. No account-deletion flow was executed here.

## 3. Permission changes

### Anonymous access

All table privileges were revoked from `anon` for the eight physical application/shared tables. The two new Taskburst views also have no anonymous privileges. Anonymous table reads were tested and denied for all ten objects. Owner RLS was already enabled on the physical tables and remains enabled.

### Signed-in access

Existing owner-scoped access remains on shared profiles, shared sync tables, and Noventrum state. `TRUNCATE`, `REFERENCES`, and `TRIGGER` were revoked from `authenticated` on:

- `kommenszlapf_profiles`
- `kommenszlapf_sync_requests`
- `kommenszlapf_user_data`
- `noventrum_state`

Taskburst's physical tables previously had owner RLS policies but lacked the corresponding signed-in grants. The following grants now make those existing policies usable:

| Taskburst object | Signed-in operations | RLS restriction |
| --- | --- | --- |
| `taskburst_reminders` | Read, create, update, delete | Own `user_id` only |
| `taskburst_push_devices` | Read, create, update, delete | Own `user_id` only |
| `taskburst_notifications` | Read, update | Own `user_id` only; no client create/delete |
| `taskburst_push_queue` | Read only | Own `user_id` only; no client queue mutations |
| `taskburst_user_data` | Read, create, update, delete | Underlying owner RLS plus Taskburst namespace filter/check |
| `taskburst_sync_requests` | Read, create, delete | Underlying owner RLS plus Taskburst namespace filter/check; no update policy |

New view privileges were explicitly reset and re-granted to avoid inherited extra operations from database default privileges. Existing service-role access was retained, and the service role was granted access to the new views.

RLS governs rows, not authentication between applications. A signed-in identity in this shared Supabase project can access its own rows in the app-facing tables permitted above. This is owner isolation, not separate credentials per app. The service role still bypasses RLS across the shared database and must remain server-only; no new service credential was issued or exposed.

## 4. Owner-policy efficiency changes

Fifteen existing policy definitions now evaluate identity through `(SELECT auth.uid()) = user_id` rather than calling `auth.uid()` directly for every row:

- Profile: view, insert, update, delete.
- Shared user data: view, insert, update, delete.
- Shared sync requests: view, create, delete.
- Noventrum state: `own state`.
- Taskburst: `Own reminders`, `Own notification devices`, `View own pending alerts`.

The two shared update policies now explicitly repeat the owner check in `WITH CHECK`, preserving the prior implicit update restriction. Policy names, roles, allowed operations, and owner semantics remain unchanged. Taskburst notification policies already used a subquery and were not altered.

The performance advisor's per-row authentication warnings cleared after this change. No measured runtime-speed or billing-savings claim is made.

## 5. New Taskburst views and compatibility rules

Both views are ordinary, automatically updatable filtered views with:

- `security_invoker = true`: queries use the caller's privileges and the backing table's owner RLS, not the view creator's elevated rights.
- `WHERE app = 'taskburst'`.
- `WITH CASCADED CHECK OPTION`: writes through the view cannot create or change a row outside the Taskburst namespace.

`taskburst_user_data` exposes unchanged backing columns:

```text
id, user_id, app, key, value, updated_at, created_at,
rev, deleted, device_id, change_id, client_ts
```

`taskburst_sync_requests` exposes:

```text
id, user_id, app, device_id, request_id, created_at
```

Use the exact lowercase namespace `taskburst`, and include `app: 'taskburst'` when inserting through a view. Views have no independent primary key or unique constraint. Do not assume PostgREST upsert `onConflict` behavior or relationship discovery will match a physical table; those client operations were not exercised here.

**Existing sync remains the authoritative write path for versioned Taskburst data.** A direct insert/update through a view does not replace the revision/conflict-resolution logic of the RPCs. Keep existing `kommenszlapf_sync_push` / `kommenszlapf_sync_pull` calls with `p_app = 'taskburst'` unless a separately tested integration changes that design.

No shared sync RPC signature or body was changed, including:

```text
kommenszlapf_sync_pull(p_app text, p_since bigint, p_limit integer)
kommenszlapf_sync_push(p_app text, p_device text, p_changes jsonb)
kommenszlapf_sync_gc(p_app text)
```

No Taskburst reminder/dispatch function, scheduled job, trigger, edge function, or client code was changed. The developer rollout choice was explicitly confirmed: keep compatibility now; coordinate any physical relocation later. Do not copy rows into a new competing write store or switch one writer in isolation.

## 6. Safe index cleanup

Removed only the redundant standalone index:

```text
public.kommenszlapf_user_data_uniq
```

It duplicated `(user_id, app, key)` and was not owned by a constraint. Kept the existing unique constraint and its index:

```text
kommenszlapf_user_data_user_id_app_key_key
```

A precondition check confirmed the retained unique constraint existed and was validated before removing the duplicate. Uniqueness and shared-sync conflict keys remain intact. No table data was deleted. The duplicate-index performance warning cleared.

## 7. Documentation added inside Supabase

Added descriptive comments to all eight physical tables and both Taskburst views, explaining their app ownership, privacy, and compatibility purpose. Added column comments for:

- `kommenszlapf_profiles.user_id`: canonical shared identity.
- `kommenszlapf_user_data.app`: namespace semantics.
- `noventrum_state.data`: Noventrum-only user-entered state.

These are readable through database metadata; no public directory of accounts or cross-user data view was created.

## 8. Data preservation and verification

The first migration used a five-second lock timeout and a sixty-second statement timeout, locked the eight existing physical tables against concurrent writes, and computed row-content fingerprints inside the same transaction before and after the changes. It would raise an exception and roll back on any mismatch. It completed successfully.

Aggregate counts after the changes:

| Physical data | Rows |
| --- | ---: |
| Unified profiles | 1 |
| Noventrum state | 1 |
| Shared sync records, all currently Taskburst | 35 |
| Shared sync requests | 0 |
| Taskburst reminders | 1 |
| Taskburst notifications | 0 |
| Taskburst push devices | 0 |
| Taskburst push queue | 0 |

The Taskburst data view returns the same 35 backing records. These are counts only; no usernames, emails, device tokens, financial payloads, or Taskburst payloads were exported.

An early review fingerprint for the shared sync table differed from a later read. Two records had updated timestamps after that early review, before the migration. This is distinct from the migration's locked before/after comparison, which passed; the exact external writer was not traced. Do not interpret the early and late reads as proof that no other app activity occurred during the entire review window.

Read-only database role tests passed for all ten objects:

1. Existing owner could read exactly their own records.
2. The same owner's queries could not read other owners' records.
3. An unrelated generated identity could read no records.
4. Anonymous reads failed with insufficient privileges.

Tests used temporary transaction-local identity settings inside the database. They did not create accounts, modify `auth.users`, insert finance/Taskburst records, or emit private rows. The repeatable test is retained in `tests/database-access.test.sql`; its DO block was executed successfully in the second migration.

Additional checks confirmed seven validated profile links, no anonymous read privileges, no signed-in truncation privileges, the view filters/security-invoker settings, and preserved uniqueness after index cleanup. Noventrum's dashboard loaded and its client menu opened without browser runtime or same-origin HTTP errors. The latest project check reported `build OK`.

## 9. Security limitations and remaining warnings

The backend security scan returned one informational finding: leaked-password protection is disabled. This setting was not changed. An authorised database owner should enable it in Supabase Auth's password-security settings if available for the project's plan. Guidance: https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection

The database linter still reports:

- Ten signed-in GraphQL schema-visibility warnings. These concern discoverable object/column names on intentionally signed-in-readable tables/views. Owner RLS remains enforced. Supabase's guidance explicitly notes these can be intentional. Revoking the required read privileges simply to hide schema names would break app reads, so they were retained. The GraphQL endpoint was not disabled because other applications' use of it was not established.
- Three pre-existing warnings for signed-in access to the shared `SECURITY DEFINER` sync RPCs. The supplied existing function definitions scope operations to `auth.uid()` and `p_app`; signatures and behavior were retained to avoid breaking Taskburst sync. This is not a full concurrency or conflict-resolution audit.
- The pre-existing leaked-password protection warning above.

The final performance advisor reported no remaining findings. This is not a guarantee that every workload is optimal or every part of the application is secure.

Reference for intentional GraphQL visibility and security-invoker views: https://supabase.com/docs/guides/observability/advisors

No full Taskburst browser test, real signed-in Noventrum roundtrip, push delivery, profile creation, account deletion, direct-view upsert, or disaster-recovery restore was performed. Database-level read isolation was tested, but real client writes still require the owning app's integration tests. No full data backup or PITR configuration was verified; the preservation check is not a substitute for backups.

## 10. Exact migration files

Applied once; do not re-run against this already migrated database:

1. `supabase/migrations/20261231032506_cb52b383-c01e-4363-b2de-215fe27799e8.sql`
   - Locked row-preservation verification, permissions, seven account links, fifteen policy optimisations, two views, and metadata comments.
2. `supabase/migrations/20261231032654_2da9f429-54ec-48e1-b28a-d99dde898432.sql`
   - Reset/re-grant view permissions and execute read-only owner/unrelated/anonymous isolation tests.
3. `supabase/migrations/20261231033008_14aca094-928d-4a84-b610-b8c789909a90.sql`
   - Remove only the duplicate standalone index after checking the retained uniqueness constraint.

No frontend behavior was changed for this request. Supabase-generated types were refreshed by the migration tooling. The app's architecture guidance and roadmap record the compatibility boundary.

## 11. Taskburst developer checklist

- Keep the current Supabase project, unified account identity, shared sync RPCs, namespace, and backing tables.
- Refresh your generated database types to include the new views and profile relationships.
- Use `user.id` / canonical profile `user_id`, never the profile row `id`, in every application owner field.
- Ensure a profile exists before saving app records. Surface foreign-key errors without deleting existing data.
- Test owner-only create/update/delete for reminders/devices, owner notification updates, and read-only client queue access using two disposable accounts in a safe test environment.
- Keep notification creation/deletion and queue writes in authenticated server/service paths. Never expose the service role to a browser.
- Use the new views as optional Taskburst-only access interfaces; keep revisioned writes on the existing sync RPCs.
- Test views before adopting upsert, embedded relationships, or realtime subscriptions; none was switched automatically.
- Test profile/account deletion intentionally and separately; existing auth cascades were not removed.
- Coordinate any future physical split across every reader and writer, with a verified backup and reconciliation plan. Do not migrate the live 35 shared-sync records independently.
