import { NextResponse, type NextRequest } from "next/server";
import { plugnetEnabled, PENDING_COOKIE, type Pending } from "@/lib/server/plugnet";
import { decodeSigned, shortCookie } from "@/lib/server/session";

export const dynamic = "force-dynamic";

/** GET: the PlugNet person waiting to finish signing up (name and email only), or null. */
export async function GET(req: NextRequest) {
  const p = plugnetEnabled() ? decodeSigned<Pending>(req.cookies.get(PENDING_COOKIE)?.value) : null;
  return NextResponse.json({ pending: p ? { email: p.email, name: p.name } : null }, { headers: { "Cache-Control": "no-store" } });
}

/** DELETE: "Use a password instead" — forget the PlugNet details. */
export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(shortCookie(PENDING_COOKIE, null, 0));
  return res;
}
