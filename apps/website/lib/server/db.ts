import "server-only";
import postgres from "postgres";
import { env } from "./env";

type Sql = ReturnType<typeof postgres>;
const g = globalThis as unknown as { __asetSql?: Sql };

/** One shared connection pool. prepare:false keeps it compatible with Supabase's transaction pooler. */
export function sql(): Sql {
  if (!g.__asetSql) g.__asetSql = postgres(env.databaseUrl(), { prepare: false, max: 5, idle_timeout: 20, onnotice: () => {} });
  return g.__asetSql;
}
