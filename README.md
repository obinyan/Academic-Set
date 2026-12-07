# A-set workspace

This repository is a pnpm monorepo. The public A-set website lives in `apps/website`; the authenticated education platform can be added as a separate app later.

## Apps

- `apps/website` — public A-set website (homepage, How A-set Works, and Contact & Help)

## Run the website

```powershell
pnpm install
pnpm dev
```

Open http://localhost:3000.

## Build

```powershell
pnpm build
pnpm start
```

Root scripts delegate to `@a-set/website`. Generated learning photos and public assets live in `apps/website/public`.
