import "server-only";
import * as oidc from "openid-client";
import { LIVE } from "@/lib/dev-flag";

/*
 * "Continue with PlugNet": sign in or sign up to A-set with a PlugNet account.
 * PlugNet is an OpenID Connect provider (the PlugNet Accounts Supabase project). A-set's server does the
 * whole exchange, so no PlugNet secret ever reaches the browser. People are matched to A-set accounts by
 * their PlugNet user id once linked, otherwise by their verified email address.
 * Turned on only when all three PLUGNET_* settings are filled in, in live mode.
 */

export const FLOW_COOKIE = "aset_plugnet_flow";
export const PENDING_COOKIE = "aset_plugnet_pending";
export const FLOW_SECONDS = 10 * 60;
export const PENDING_SECONDS = 20 * 60;

export type Flow = { state: string; nonce: string; verifier: string; intent: "signin" | "signup"; as?: string; staffRole?: string };
/** A PlugNet person who signed in but has no A-set account yet: they finish the create-account form. */
export type Pending = { sub: string; email: string; name: string };

const settings = () => ({
  issuer: process.env.PLUGNET_ISSUER?.trim() ?? "",
  clientId: process.env.PLUGNET_CLIENT_ID?.trim() ?? "",
  clientSecret: process.env.PLUGNET_CLIENT_SECRET?.trim() ?? "",
});

export function plugnetEnabled() {
  const s = settings();
  return LIVE && Boolean(s.issuer && s.clientId && s.clientSecret);
}

let cached: { key: string; config: Promise<oidc.Configuration> } | null = null;
export function plugnetConfig() {
  const s = settings();
  const key = `${s.issuer}|${s.clientId}`;
  if (!cached || cached.key !== key) {
    // Plain http is allowed only for a PlugNet running on this computer (local tests).
    const local = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/.test(s.issuer);
    const config = oidc.discovery(new URL(s.issuer), s.clientId, undefined, oidc.ClientSecretBasic(s.clientSecret), local ? { execute: [oidc.allowInsecureRequests] } : undefined);
    config.catch(() => { if (cached?.config === config) cached = null; });
    cached = { key, config };
  }
  return cached.config;
}

/** Where PlugNet sends people back to. APP_URL (e.g. https://a-set.example) wins; otherwise this request's own address. */
export function callbackUrl(requestUrl: string) {
  const base = process.env.APP_URL?.trim() || new URL(requestUrl).origin;
  return new URL("/api/plugnet/callback", base).toString();
}

export async function startUrl(requestUrl: string, intent: Flow["intent"], extra: { as?: string; staffRole?: string }) {
  const config = await plugnetConfig();
  const flow: Flow = { state: oidc.randomState(), nonce: oidc.randomNonce(), verifier: oidc.randomPKCECodeVerifier(), intent, ...extra };
  const url = oidc.buildAuthorizationUrl(config, {
    redirect_uri: callbackUrl(requestUrl),
    scope: "openid email profile",
    code_challenge: await oidc.calculatePKCECodeChallenge(flow.verifier),
    code_challenge_method: "S256",
    state: flow.state,
    nonce: flow.nonce,
    ...(intent === "signup" ? { prompt: "select_account" } : {}),
  });
  return { url, flow };
}

/** Finish the exchange: checks state, PKCE, nonce and the signed ID token, then returns who this is. */
export async function finish(requestUrl: string, flow: Flow): Promise<{ sub: string; email: string; name: string; emailVerified: boolean }> {
  const config = await plugnetConfig();
  // The callback URL PlugNet saw must match exactly, including when APP_URL is set.
  const current = new URL(requestUrl);
  const expected = new URL(callbackUrl(requestUrl));
  expected.search = current.search;
  const tokens = await oidc.authorizationCodeGrant(config, expected, { pkceCodeVerifier: flow.verifier, expectedState: flow.state, expectedNonce: flow.nonce, idTokenExpected: true });
  const claims = tokens.claims()!;
  let email = typeof claims.email === "string" ? claims.email : "";
  let name = typeof claims.name === "string" ? claims.name : "";
  let verified = claims.email_verified === true;
  // Some providers keep email and name out of the ID token: ask the userinfo endpoint for them.
  if ((!email || !name) && config.serverMetadata().userinfo_endpoint) {
    const info = await oidc.fetchUserInfo(config, tokens.access_token, claims.sub);
    email ||= typeof info.email === "string" ? info.email : "";
    name ||= typeof info.name === "string" ? info.name : "";
    if (claims.email_verified === undefined) verified = info.email_verified === true;
  }
  return { sub: claims.sub, email: email.trim(), name: name.trim(), emailVerified: verified };
}
