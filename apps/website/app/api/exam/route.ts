import { NextResponse, type NextRequest } from "next/server";
import { runExamAction, ActionError } from "@/lib/server/runner";
import { decodeSession, SESSION_COOKIE } from "@/lib/server/session";

export const dynamic = "force-dynamic";

/** POST { name, args } — saving an answer, the test page's check-in, or a monitoring event. Returns the server's time too. */
export async function POST(req: NextRequest) {
  let body: { name?: string; args?: unknown[] };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Bad request." }, { status: 400 }); }
  const s = decodeSession(req.cookies.get(SESSION_COOKIE)?.value);
  try {
    const out = await runExamAction({ name: String(body.name ?? ""), args: body.args ?? [], session: s ? { userId: s.u, role: s.r } : null });
    return NextResponse.json({ result: out.result, serverTime: Date.now() }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof ActionError) return NextResponse.json({ error: e.message, serverTime: Date.now() }, { status: e.status });
    console.error("[aset] exam action failed", body.name, e);
    return NextResponse.json({ error: "Something went wrong on our side. Please try again." }, { status: 500 });
  }
}
