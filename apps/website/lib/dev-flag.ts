/**
 * LIVE: the app uses the real backend (database + accounts). Set NEXT_PUBLIC_ASET_BACKEND=live
 * in .env.local / Vercel once the Supabase project is set up (see docs/BACKEND-SETUP.md).
 * Without it the app runs in demo mode, keeping everything in this browser.
 */
export const LIVE = process.env.NEXT_PUBLIC_ASET_BACKEND === "live";

/**
 * Developer tools (the /dev page, the floating DEV button, and opening workspaces without signing in).
 * Demo mode only: on while running `pnpm dev`, or on a deployed demo when NEXT_PUBLIC_ASET_DEV_TOOLS=true.
 * Always off in live mode, so real accounts and sign-in rules apply.
 */
export const DEV_TOOLS = !LIVE && (process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_ASET_DEV_TOOLS === "true");
