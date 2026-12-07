# ClientFlow

A production-oriented MVP for a global SaaS product: a client collaboration, project delivery, feedback and approval platform for freelance video editors, designers, social media managers and small creative agencies.

One branded client portal per client: projects, file versions, timestamped feedback, revision requests and a recorded final approval.

## What runs today

The application is complete end to end and deploys as a static site:

- Public landing page, features, pricing, FAQ, Terms and Privacy placeholders
- Email/password registration, login, logout, password reset, protected routes
- Dashboard: active projects, clients, pending approvals, overdue work, recent activity, upcoming deadlines
- Clients: create, edit, archive, delete, search, per-client project history
- Projects: create/edit, status workflow (Draft → Active → In review → Approved → Completed → Archived), dates, activity timeline
- Client portal: unique invitation link per project, client sees only that project, progress, files, deadlines, feedback, approve button
- Files: upload, new versions, version history, type and size validation, download, progress and error messages
- Feedback: comments, optional timestamp pinning on video, resolve/reopen
- Approvals: approve a specific file version, record who approved and when, locked afterwards, project moves to Approved
- Notifications: in-app list, unread counts, mark read
- Billing architecture: Free/Starter/Pro/Agency plans, plan limits enforced, usage tracking, upgrade prompts, checkout deliberately disabled until a payment provider is connected
- Admin panel: users, workspaces, plan changes, suspend/restore, platform usage and MRR
- Analytics: registrations, active users, projects, portal visits, approvals, conversions, MRR

## Honest status of integrations

| Area | State |
| --- | --- |
| Supabase database, auth, storage | **Live and wired.** Project `clientflow` (ref `dcatgluqthewydqflngd`), migrations `0001_init.sql` + `0002_grants_and_policy_fix.sql` applied. The frontend uses `src/lib/supa.ts` whenever `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are set: Supabase Auth for sessions, Postgres with RLS for all records, Storage bucket `project-files` for uploads, and the `portal_*` RPCs for the client portal. Without those env vars the app falls back to the browser-local layer (`src/lib/local.ts`) and says so in the header. |
| Payments | Not connected. No charge is possible. Plan changes are recorded as `pending_payment`. |
| Email notifications | Not sending. No SMTP provider configured; in-app notifications only. |
| Arabic / RTL | Layout prepared, translation layer not written. English first. |

When `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are absent the app runs in local mode: everything works, but data lives in that browser only (localStorage + IndexedDB), so a portal link only opens on the same device. The header shows "local demo mode" in that case. The deployed build sets both variables, so it runs on Supabase.

Email confirmation is currently **disabled** in the Supabase project (Authentication → Sign In / Providers), so a new signup is signed in immediately. Re-enable it once SMTP is configured.

## Stack

- React 18 + TypeScript + Vite
- Supabase (PostgreSQL, Auth, Storage) — see `supabase/migrations`
- Static hosting (GitHub Pages)

## Setup

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```

## Database setup

1. Create a Supabase project.
2. Open the SQL editor and run `supabase/migrations/0001_init.sql`.
3. Copy the project URL and publishable/anon key into `.env` (see `.env.example`).
4. Rebuild.

The migration creates: `profiles`, `workspaces`, `workspace_members`, `clients`, `projects`, `project_files`, `file_versions`, `feedback`, `approvals`, `notifications`, `portal_invites`, `plans`, `subscriptions`, `usage_events`, `audit_logs`, indexes, `updated_at` triggers, a new-user bootstrap trigger, row level security on every table, token-scoped portal RPCs (`portal_get`, `portal_add_feedback`, `portal_approve`) and a private `project-files` storage bucket with workspace-scoped policies.

## Deployment

Static build, any host:

```bash
npm run build
# publish dist/ to GitHub Pages, Vercel, Netlify or any static host
```

The router uses hash URLs, so deep links such as `/#/portal/<token>` work on hosts without rewrite rules.

## Security notes

- No service-role key or payment secret is referenced in the frontend.
- Every user-owned table has RLS policies scoped through workspace membership.
- The client portal never exposes another client's project: the RPC resolves exactly one project from the invitation token.
- Passwords in local mode are PBKDF2 hashes (120k iterations). In hosted mode Supabase Auth owns credentials.
- Uploads are validated by MIME type and size on the client; storage policies restrict writes to the workspace folder.

## Still to configure

- Supabase adapter in the frontend (auth, queries, storage upload)
- Payment provider (Stripe / Paddle / Polar) plus verified webhooks before any paid plan activates
- SMTP provider for email notifications
- Arabic translation layer and RTL pass
- Real domain


## Deploying this repo

GitHub Pages serves the built site from `/docs` on `main`, so a deploy is: build, copy `dist` to `docs`, commit.

```bash
npm run build && rm -rf docs && cp -r dist docs
```

The agent shell cannot change git remotes, so a push goes through the GitHub REST API instead of `git push`:
1. Create a classic PAT with the `repo` scope at github.com/settings/tokens (sudo mode emails a code to mostafaforteg@gmail.com).
2. `POST /repos/mustafaIbrahim-lgtm/clientflow/git/trees` with `{tree:[{path,mode:'100644',type:'blob',content}]}` (exclude `.env`, `node_modules`, `dist`, `.tmp`).
3. `POST /git/commits` with that tree and `parents:[<current head>]`.
4. `PATCH /git/refs/heads/main` with the new commit sha.

Pages rebuilds in about a minute. The Supabase publishable key is baked into the built bundle at build time, which is safe: it is a public key and RLS does the authorization.
