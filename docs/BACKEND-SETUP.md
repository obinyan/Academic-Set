# A-set backend setup (Supabase)

This guide connects A-set to its real database and accounts. Until you finish it, the app keeps running in **demo mode** (everything stored in your browser, `/dev` page available).

Time needed: about 20 minutes.

---

## 1. Create the Supabase project

1. Go to **supabase.com** → sign up (free) → **New project**.
2. **Name:** `a-set`. **Database password:** click *Generate*, then save it in a password manager (you need it in step 3).
3. **Region:** choose the one closest to Nigeria (for example *West EU (London)* or *Central EU (Frankfurt)*). Write it down; the Privacy Policy needs it (section 11).
4. Click **Create new project** and wait about 2 minutes.

## 2. Create the tables

1. In the project, open **SQL Editor** → **New query**.
2. Open `apps/website/supabase/migrations/0001_init.sql` from the project folder, copy everything, paste it in, click **Run**.
3. You should see "Success. No rows returned". Under **Table Editor** you'll now see tables such as `institutions`, `users`, `assessments`.
4. New query again: paste `apps/website/supabase/migrations/0002_plugnet.sql` → **Run**. This adds the `plugnet_links` table for "Continue with PlugNet". (If you ran 0001 before 19 Dec, just run 0002.)

## 3. Collect the keys

| What | Where in Supabase | Goes into |
|---|---|---|
| Project URL | **Project Settings → API → Project URL** | `NEXT_PUBLIC_SUPABASE_URL` |
| anon / public key | **Project Settings → API → Project API keys → `anon` `public`** | `NEXT_PUBLIC_SUPABASE_ANON_KEY` |
| service_role key | **Project Settings → API → `service_role` `secret`** | `SUPABASE_SERVICE_ROLE_KEY` |
| Database connection string | **Connect** (top bar) → **Connection string** → **Transaction pooler** (port 6543). Replace `[YOUR-PASSWORD]` with the database password from step 1 | `DATABASE_URL` |

**The service_role key and the database password are secrets.** Never put them in chat, email, screenshots or GitHub.

You also need a **session secret**: any random text of at least 32 characters. To make one, open PowerShell and run:

```powershell
-join ((48..57) + (65..90) + (97..122) | Get-Random -Count 48 | ForEach-Object { [char]$_ })
```

## 4. Turn it on locally

1. In `apps/website`, copy `.env.example` to a new file named **`.env.local`** (same folder).
2. Fill in the seven values. Set `NEXT_PUBLIC_ASET_BACKEND=live` and `AUTH_PROVIDER=supabase`. (The `PLUGNET_*` lines stay empty until step 6.)
3. In PowerShell, from the project root:

```powershell
pnpm install
pnpm dev
```

4. Open `http://localhost:3000/platform/create-account` → **Admin** → create your institution. You're now using the real database. In Supabase → **Table Editor → institutions** you should see it.

`.env.local` is never uploaded to GitHub (it's in `.gitignore`). To go back to demo mode, change `NEXT_PUBLIC_ASET_BACKEND` to `demo` and restart `pnpm dev`.

## 5. Turn it on for the live site (Vercel)

1. Vercel → your project → **Settings → Environment Variables**.
2. Add the same seven variables (`NEXT_PUBLIC_ASET_BACKEND`, `AUTH_PROVIDER`, `DATABASE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SESSION_SECRET`) for **Production** (and **Preview** if you want previews to use it too).
3. Remove `NEXT_PUBLIC_ASET_DEV_TOOLS` if you set it before.
4. Commit and push, including the updated **`pnpm-lock.yaml`** (it changes after `pnpm install` because new packages were added). Vercel will refuse to build if the lockfile is out of date.
5. Redeploy. Sign up on the live site as your institution's admin.

**Tip:** use one Supabase project for testing and a separate one for real schools later, so test data never mixes with real data.

---

## 6. Turn on "Continue with PlugNet" (after the PlugNet account site exists)

Skip this until the **PlugNet Accounts** Supabase project is set up. Until then A-set works with email and password only, and the PlugNet buttons stay hidden.

1. In the **PlugNet Accounts** project: **Authentication → OAuth Server** → turn it on, then **Add OAuth app** (name: `A-set`, type: **confidential**; if asked for the token authentication method, keep the default `client_secret_basic`). The project must use asymmetric JWT signing keys (RS256 or ES256), which Supabase needs for sign-in tokens, and the PlugNet accounts site provides the consent page; both are part of building PlugNet Accounts.
2. **Redirect URL:** `https://<your A-set address>/api/plugnet/callback` (and `http://localhost:3000/api/plugnet/callback` if you want to test locally).
3. Copy the **Client ID** and **Client secret** it shows. The secret is shown once: keep it in your password manager. Never put it in chat, email, screenshots or GitHub.
4. Add to `.env.local` and to Vercel → Environment Variables (Production):
   - `PLUGNET_ISSUER` = the PlugNet Accounts issuer URL: `https://<accounts project>.supabase.co/auth/v1` (or the accounts site's own domain once it has one)
   - `PLUGNET_CLIENT_ID` = the Client ID
   - `PLUGNET_CLIENT_SECRET` = the Client secret (**server only**, never `NEXT_PUBLIC_`)
   - `APP_URL` = A-set's address, e.g. `https://a-set.example` (optional; makes the return address exact)
5. Redeploy. **Sign in** and **Create account** now show **Continue with PlugNet**.

## How it works (for developers)

- **One set of rules.** All rules live in `lib/demo-store.ts`. The browser runs an action instantly on its copy of the data, then sends the same action (name, arguments and the random numbers used for new ids) to `POST /api/action`. The server (`lib/server/runner.ts`) locks the institution, loads its data, runs the **same function** on the real data, checks every change belongs to that institution, saves the differences and commits. If the server disagrees, the page shows "Not saved: …" and reloads the real data.
- **What each person receives** comes from `GET /api/snapshot`, filtered in `lib/server/visibility.ts` (no access codes for non-admins; students get no answer keys before results, no other students' marks, attempts or payments; guardians only their linked children and what the admin shares; private messages and notes only for their owners).
- **Passwords** are handled by Supabase Auth and never stored in A-set's tables. Signing in, signing up, changing a password, guardian invite codes and licence keys wait for the server (`serverAction`).
- **Sessions:** a signed, http-only cookie (`aset_session`, 30 days) holds the user id and the active workspace.
- **Storage:** one table per collection (`id`, `institution_id`, `data` JSON). Row-level security is on with no policies, so the public Supabase key can't read anything; only the server (with `DATABASE_URL`) can.
- **Adding a function that changes data:** add it to `lib/demo-store.ts` (it must call `write(db)`), then run `python scripts/gen-store.py` to update `lib/store.ts` and the server's allowed list (`lib/action-names.ts`).
- **Testing without Supabase:** `AUTH_PROVIDER=local` keeps hashed passwords in the `local_auth` table of any Postgres database. Use it for tests only.

- **Tests and exams (phase 2):** timers follow the server's clock; answers after time + 30 s are refused; expired tests submit themselves; answers, check-ins and exam events use the quick path `POST /api/exam`. See the product guide §9.
- **PlugNet sign-in:** `lib/server/plugnet.ts` and `app/api/plugnet/*`; see the product guide §9.

## Not in this phase yet

- Live updates between devices: the app currently checks for changes every 20 seconds and when you return to the tab (phase 3).
- File uploads, password reset by email, and emails (phase 3). Until then, admins reset passwords from **Students** or **Staff**.
- A-set owner console for licence keys (phase 4). To issue a key before then, add a row to `licence_keys` in the Table Editor: `id` = the key (e.g. `ASET-LIC-XXXX-XXXX`), `institution_id` = empty text, `data` = `{"key":"ASET-LIC-XXXX-XXXX","label":"School name","createdAt":"2026-12-10T00:00:00.000Z"}`.
- Accepting the Terms at first sign-in, sign-in rate limiting and a full security review (phase 4).
