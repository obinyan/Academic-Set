import "server-only";

/** Server settings. Values come from .env.local (local) or Vercel → Settings → Environment Variables. */
function need(name: string) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing environment variable ${name}. See docs/BACKEND-SETUP.md.`);
  return v;
}

export const env = {
  /** Postgres connection string (Supabase → Project Settings → Database → Connection string, "Transaction pooler"). */
  databaseUrl: () => need("DATABASE_URL"),
  /** "supabase" (default) or "local" (passwords kept in this database; for testing only). */
  authProvider: () => (process.env.AUTH_PROVIDER === "local" ? "local" : "supabase") as "local" | "supabase",
  supabaseUrl: () => need("NEXT_PUBLIC_SUPABASE_URL"),
  supabaseAnonKey: () => need("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
  supabaseServiceKey: () => need("SUPABASE_SERVICE_ROLE_KEY"),
  /** At least 32 random characters. Signs the session cookie. */
  sessionSecret: () => {
    const s = need("SESSION_SECRET");
    if (s.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters.");
    return s;
  },
  secureCookies: () => process.env.NODE_ENV === "production",
};
