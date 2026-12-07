# A-set workspace

This repository is a pnpm monorepo for the A-set product.

## Apps

- `apps/website` — public A-set website: home, How A-set Works, Contact & Help.
- `apps/platform` — authenticated-workspace foundation: institution sign-in, account activation, and the student home dashboard.

## Run locally

```powershell
pnpm install
pnpm dev:website
pnpm dev:platform
```

The public website runs at http://localhost:3000. The platform runs at http://localhost:3001.

## Build

```powershell
pnpm build:website
pnpm build:platform
pnpm build:all
```

The default `pnpm dev` and `pnpm build` commands continue to target the public website. Platform authentication and live data persistence are not connected yet; the current platform screens are the first front-end build.
