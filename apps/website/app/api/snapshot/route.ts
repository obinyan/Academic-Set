import { NextResponse, type NextRequest } from "next/server";
import { loadForSession, withDb } from "@/lib/server/runner";
import { visibleTo } from "@/lib/server/visibility";
import { decodeSession, sessionCookie, SESSION_COOKIE } from "@/lib/server/session";

export const dynamic = "force-dynamic";

/** GET — the signed-in person's data (filtered to what they may see), or { db: null } when signed out. */
export async function GET(req: NextRequest) {
  const s = decodeSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!s) return NextResponse.json({ db: null, serverTime: Date.now() }, { headers: { "Cache-Control": "no-store" } });
  try {
    const loaded = await loadForSession({ userId: s.u, role: s.r });
    if (!loaded) {
      const res = NextResponse.json({ db: null });
      res.cookies.set(sessionCookie(null));
      return res;
    }
    const db = withDb(loaded.db, () => visibleTo(loaded.db, loaded.me, loaded.role));
    return NextResponse.json({ db, serverTime: Date.now() }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[aset] snapshot failed", e);
    return NextResponse.json({ error: "Could not load your data." }, { status: 500 });
  }
}
