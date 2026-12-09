# A-set website and platform

The A-set public website and authenticated platform entry screens are one Next.js app in a pnpm workspace. One Vercel project deploys both from `apps/website`.

## Documentation

The full product and backend guide — roles, rules, flows, routes, data model, backend plan, feature status and a change log of every decision, bug and fix — is in [`docs/A-SET-PRODUCT-GUIDE.md`](docs/A-SET-PRODUCT-GUIDE.md). Keep it updated with every change.

## Routes

Public website
- `/` — homepage
- `/how-it-works` — platform guide
- `/contact` — Contact & Help

Platform access
- `/platform/create-account` — sign up as **Admin** (creates an institution), **Teacher** (class or subject, needs a teacher access code) or **Student** (needs a student access code)
- `/platform/sign-in` — sign in as **Student**, **Teacher** or **Staff & Admin** (general admin, year admin, exam board)

Workspaces
- `/platform/admin` — general admin: access codes, staff accounts, people
- `/platform/year-admin` — year admin (account created by the general admin)
- `/platform/exam-board` — exam board: approves and publishes graded tests and exams (account created by the general admin)
- `/platform/class-teacher` and `/platform/subject-teacher` — a teacher can add the other workspace and switch between them
- `/platform/student` — student dashboard

## Accounts (temporary)

Accounts, access codes and sessions are sample data saved in the browser (`apps/website/lib/demo-store.ts`). This lets the whole flow be tested before a real backend exists. Passwords are stored in plain text, so replace this with a real database and authentication before onboarding real users.

## Developer tools

While running `pnpm dev`:
- Open http://localhost:3000/dev to see every page, load a demo institution with one account per role, and open any workspace as that account.
- A floating **DEV** button on platform pages jumps to any page.
- Workspaces open without signing in (a yellow banner says so).

None of this exists in the production build: `/dev` returns 404, the DEV button is hidden, and signed-out visitors are sent to sign-in.

Testing is done locally. (An optional switch, `NEXT_PUBLIC_ASET_DEV_TOOLS=true`, can turn the developer tools on for a deployed site, but it is intentionally not used.)

## Run locally

```powershell
pnpm install
pnpm dev
```

Open http://localhost:3000. To browse every page, use http://localhost:3000/dev.

## Build

```powershell
pnpm build
pnpm start
```

## Vercel

Use one Vercel project for this repository and set its Root Directory to `apps/website`. Deploy the website and platform routes together. No separate platform project or `NEXT_PUBLIC_PLATFORM_URL` setting is needed.
