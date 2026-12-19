import { NextResponse, type NextRequest } from "next/server";
import { runAction, ActionError } from "@/lib/server/runner";
import { decodeSession, decodeSigned, encodeSession, sessionCookie, shortCookie, SESSION_COOKIE } from "@/lib/server/session";
import { plugnetEnabled, PENDING_COOKIE, type Pending } from "@/lib/server/plugnet";

/** POST { name, args, randoms } — runs one action on the server (see lib/server/runner.ts). */
export async function POST(req: NextRequest) {
  let body: { name?: string; args?: unknown[]; randoms?: number[] };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Bad request." }, { status: 400 }); }
  const s = decodeSession(req.cookies.get(SESSION_COOKIE)?.value);
  const plugnet = plugnetEnabled() ? decodeSigned<Pending>(req.cookies.get(PENDING_COOKIE)?.value) : null;
  try {
    const out = await runAction({ name: String(body.name ?? ""), args: body.args ?? [], randoms: body.randoms ?? [], session: s ? { userId: s.u, role: s.r } : null, plugnet });
    const res = NextResponse.json({ result: out.result, serverTime: Date.now() });
    if (out.session !== undefined) res.cookies.set(sessionCookie(out.session ? encodeSession(out.session.userId, out.session.role) : null));
    if (out.plugnetLinked) res.cookies.set(shortCookie(PENDING_COOKIE, null, 0));
    return res;
  } catch (e) {
    if (e instanceof ActionError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error("[aset] action failed", body.name, e);
    return NextResponse.json({ error: "Something went wrong on our side. Please try again." }, { status: 500 });
  }
}
