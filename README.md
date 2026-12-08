# A-set website and platform

The A-set public website and authenticated platform entry screens are one Next.js app in a pnpm workspace. One Vercel project deploys both from `apps/website`.

## Routes

- `/` — public A-set homepage
- `/how-it-works` — platform guide
- `/contact` — Contact & Help
- `/platform` — account creation entry
- `/platform/sign-in` — returning-user sign in
- `/platform/create-account` — invitation-based account activation
- `/platform/student` — student dashboard preview

The Platform and Sign in links share the same app and deployment. Platform opens account creation; Sign in opens sign-in. The two access screens link to each other. After clicking Sign in, the current demo opens the student dashboard without checking credentials.

## Run locally

```powershell
pnpm install
pnpm dev
```

Open http://localhost:3000. To open the platform directly, use http://localhost:3000/platform or http://localhost:3000/platform/sign-in.

## Build

```powershell
pnpm build
pnpm start
```

## Vercel

Use one Vercel project for this repository and set its Root Directory to `apps/website`. Deploy the website and platform routes together. No separate platform project or `NEXT_PUBLIC_PLATFORM_URL` setting is needed.
