import { NextResponse, type NextRequest } from "next/server";
import { plugnetEnabled, startUrl, FLOW_COOKIE, FLOW_SECONDS } from "@/lib/server/plugnet";
import { encodeSigned, shortCookie } from "@/lib/server/session";

export const dynamic = "force-dynamic";
const GROUPS = new Set(["student", "teacher", "staff", "guardian"]);
const STAFF = new Set(["admin", "year-admin", "exam-board"]);

/** GET ?intent=signin|signup&as=…&staffRole=… → sends the person to PlugNet to sign in. */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const intent = q.get("intent") === "signup" ? "signup" : "signin";
  const page = intent === "signup" ? "/platform/create-account" : "/platform/sign-in";
  if (!plugnetEnabled()) return NextResponse.redirect(new URL(page, req.url));
  const as = q.get("as") ?? undefined, staffRole = q.get("staffRole") ?? undefined;
  try {
    const { url, flow } = await startUrl(req.url, intent, { as: as && GROUPS.has(as) ? as : undefined, staffRole: staffRole && STAFF.has(staffRole) ? staffRole : undefined });
    const res = NextResponse.redirect(url);
    res.cookies.set(shortCookie(FLOW_COOKIE, encodeSigned(flow, FLOW_SECONDS), FLOW_SECONDS));
    return res;
  } catch (e) {
    console.error("[aset] PlugNet start failed", e);
    const back = new URL(page, req.url);
    back.searchParams.set("plugnet", "unavailable");
    if (as) back.searchParams.set("as", as);
    return NextResponse.redirect(back);
  }
}
