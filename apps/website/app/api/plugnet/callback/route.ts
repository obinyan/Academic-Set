import { NextResponse, type NextRequest } from "next/server";
import { ROLE_HOME } from "@/lib/demo-store";
import { plugnetEnabled, finish, FLOW_COOKIE, PENDING_COOKIE, PENDING_SECONDS, type Flow, type Pending } from "@/lib/server/plugnet";
import { findAccount, linkAccount, roleFor } from "@/lib/server/plugnet-accounts";
import { decodeSigned, encodeSigned, encodeSession, sessionCookie, shortCookie } from "@/lib/server/session";

export const dynamic = "force-dynamic";

/** PlugNet sends people back here after they sign in there. */
export async function GET(req: NextRequest) {
  const flow = decodeSigned<Flow>(req.cookies.get(FLOW_COOKIE)?.value);
  const page = flow?.intent === "signup" ? "/platform/create-account" : "/platform/sign-in";
  const go = (path: string, problem?: string) => {
    const url = new URL(path, req.url);
    if (problem) {
      url.searchParams.set("plugnet", problem);
      if (flow?.as) url.searchParams.set("as", flow.as);
      if (flow?.staffRole) url.searchParams.set("staffRole", flow.staffRole);
    }
    const res = NextResponse.redirect(url);
    res.cookies.set(shortCookie(FLOW_COOKIE, null, 0));
    return res;
  };
  if (!plugnetEnabled()) return go("/platform/sign-in");
  if (!flow) return go(page, "expired");
  if (req.nextUrl.searchParams.get("error")) return go(page, "cancelled");

  let person: Awaited<ReturnType<typeof finish>>;
  try { person = await finish(req.url, flow); }
  catch (e) { console.error("[aset] PlugNet sign-in failed", e); return go(page, "failed"); }
  if (!person.email || !person.emailVerified) return go(page, "unverified");

  const found = await findAccount(person.sub, person.email);
  if (!found) {
    // No A-set account yet: finish signing up on the create-account page, with name and email from PlugNet.
    const pending: Pending = { sub: person.sub, email: person.email, name: person.name };
    const res = go("/platform/create-account?plugnet=new");
    res.cookies.set(shortCookie(PENDING_COOKIE, encodeSigned(pending, PENDING_SECONDS), PENDING_SECONDS));
    return res;
  }
  if ("conflict" in found && found.conflict) return go(page, "linked-elsewhere");
  // Signing up with an email that already has an account just signs them in.
  const role = roleFor(found.user, flow.intent === "signup" ? undefined : flow.as, flow.staffRole);
  if (!role) return go("/platform/sign-in", "no-role");
  await linkAccount(found.user.id, person.sub, person.email);
  const res = go(ROLE_HOME[role]);
  res.cookies.set(sessionCookie(encodeSession(found.user.id, role)));
  res.cookies.set(shortCookie(PENDING_COOKIE, null, 0));
  return res;
}
