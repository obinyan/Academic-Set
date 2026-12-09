/**
 * Developer tools (the /dev page, the floating DEV button, and opening workspaces without signing in).
 * On while running `pnpm dev`. On a deployed site they are off unless the environment variable
 * NEXT_PUBLIC_ASET_DEV_TOOLS is set to "true" (e.g. in Vercel → Settings → Environment Variables).
 * Turn it off again before real users are onboarded.
 */
export const DEV_TOOLS = process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_ASET_DEV_TOOLS === "true";
