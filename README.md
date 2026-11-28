# VOFA member registration

The public GitHub Pages form sends submissions to a Supabase PostgreSQL database. Members do not need Google or another account. The public API key can insert validated records, but database row-level security grants it no read, update, or delete access. The register keeper views submissions in the Supabase dashboard.

## Set up the database

1. Sign in to [Supabase](https://supabase.com/) with the account that should own the register (for example, `joechoka@gmail.com`) and create a project.
2. Keep the Supabase project and its dashboard access private. Use a strong database password and enable two-factor authentication on the owner account.
3. In the project, open **SQL Editor**, paste and run [`supabase/schema.sql`](./supabase/schema.sql).
4. Open **Project Settings → API** and copy the **Project URL** and the legacy **anon/public key**. These two values are intended to be used by a public browser page. Never use or publish the `service_role` or secret key.
5. In [`index.html`](./index.html), replace `PASTE_SUPABASE_PROJECT_URL` and `PASTE_SUPABASE_ANON_KEY` in the `CONFIG` object with those values.
6. Commit and push `index.html` to `main`. GitHub Pages will publish the configured form.
7. Test a submission using non-sensitive test data. In Supabase, open **Table Editor → member_submissions** and confirm the row appears. Keep member data out of GitHub.

## Viewing and managing the register

Sign in to the Supabase dashboard with the project owner account and open **Table Editor → member_submissions**. Do not make the table or project public. Members cannot read the table through the form. To delete a test row or manage submissions, use the dashboard.

## Public submission and privacy

This version intentionally has no member sign-in. Anyone who can reach the form can attempt to submit; there is no identity verification, and the public endpoint may receive spam. National ID uniqueness and database validation prevent common duplicate or malformed submissions, while row-level security prevents the public page from reading records. If access must be limited to known members, use individually authenticated accounts or add a server-verified CAPTCHA before sharing the form.

The form collects personal information. Share its purpose with members, collect only details needed for VOFA registration, limit dashboard access to register keepers, and agree how long data is retained and how deletion requests are handled.
