<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Use a click-operated brand dropdown and a permanent sidebar Guide link so help remains accessible without hover precision.
- Guide practice controls reuse the real finance components under an isolated, non-persisted FinanceProvider; static store APIs remain reserved for global lifecycle/sync code so practice edits cannot reach saved finances.
- Shared dialogs constrain their height and scroll internally so form actions remain reachable on short screens.
- Global finance search opens the existing account and holding ledgers from user-owned records; it must not be a decorative input.
- Save profile/timezone and notification preferences through finance settings so they survive navigation and cloud sync; unavailable delivery services must stay disabled.
- Use `kommenszlapf_profiles.user_id` as the unified account identity; keep Noventrum in `noventrum_state` and preserve Taskburst's legacy sync backing store behind its security-invoker app views until a coordinated migration, to prevent incompatible writers or data loss.
