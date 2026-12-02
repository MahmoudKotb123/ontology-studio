# Supabase setup

## Architecture

Ontology Studio remains local-first:

- IndexedDB saves every edit locally.
- The Cloud menu saves explicit workspace checkpoints to Supabase.
- Three previous Supabase revisions are retained.
- GitHub identity `306690510` (`MahmoudKotb123`) is allowlisted in database code.
- Every client write goes through security-definer functions that repeat the identity check.
- The public client can read only rows owned by the authenticated allowlisted user.

The app includes the Supabase project URL and publishable key in
`site/src/supabase-config.js`. They are browser-public values. Do not add a service-role key,
database password, GitHub OAuth client secret, Supabase access token or personal access token to
the repository.

## Dashboard configuration

Configure these values in the Supabase dashboard:

1. **Authentication → Sign In / Providers → GitHub**
   - GitHub Enabled: on
   - Authorization callback URL on the GitHub OAuth app:
     `https://olyclmpdwrjqnwkuuapz.supabase.co/auth/v1/callback`
2. **Authentication → URL Configuration**
   - Site URL: `https://mahmoudkotb123.github.io/ontology-studio/`
   - Additional redirect URL for local testing, if needed:
     `http://127.0.0.1:8000/`

Use the GitHub OAuth app's client ID and secret only in the Supabase dashboard. Never place them in
the static site.

## Database migration

Open **Supabase → SQL Editor**, paste the contents of
`supabase/migrations/20261202132700_one_owner_cloud_workspaces.sql`, and run it once. Re-running the
migration is safe for the tables, policies and functions it declares.

Applying SQL through the SQL Editor or `supabase db query` does not record it in the CLI migration
history. After verifying the migration was applied, reconcile the history with
`supabase migration repair --remote=<project-ref> --status applied 20261202132700` before using
`supabase db push` for later migrations. This command requires a working database connection.

The migration:

- Creates `workspaces` and `workspace_revisions`.
- Revokes direct anonymous access.
- Grants authenticated clients read-only table access.
- Verifies the stable GitHub provider identity from `auth.identities`.
- Routes saves and deletes through identity-checking functions.
- Detects stale revisions instead of overwriting a newer device's work.
- Retains at most three previous revisions per workspace.

An app without this migration fails closed: the sign-in gate reports that cloud authorization could
not be verified.

## First-use check

1. Deploy the `site/` directory.
2. Open the Pages URL.
3. Sign in with `MahmoudKotb123`.
4. Open **Cloud → Save cloud checkpoint**.
5. Refresh and reopen the workspace from **Cloud → Open a cloud workspace**.
6. In a second browser profile, confirm another GitHub account sees an access-denied message.
7. Confirm unauthenticated requests are denied and unauthorized authenticated users cannot read
   workspace rows or save checkpoints.

## Free-tier operating model

The initial design deliberately avoids:

- Edge Functions.
- Realtime subscriptions.
- Automatic background synchronization.
- Large binary uploads.
- Per-keystroke network writes.

Workspace JSON remains in the database. Each save creates one full current snapshot and may move
the previous snapshot into history, so large imported ontologies consume space faster. Keep the
checkpoint limit at three, delete unused cloud workspaces from the Cloud menu, and use ZIP export
for archival backups.

Suitable follow-on features are:

- Workspace list/search by title.
- More detailed checkpoint labels.
- Cross-device continuation from the latest manual cloud save.
- A storage-usage indicator based on measured JSON size.
- Optional Supabase Storage for very large imported snapshots.

Do not enable continuous multi-device synchronization until conflict UI has been specified; the
current revision check intentionally refuses stale overwrites.
