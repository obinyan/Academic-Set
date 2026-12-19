import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "./env";

/** Signed session cookie: which A-set user is signed in, and which workspace (role) is active. */
export type SessionPayload = { u: string; r: string; e: number };
export const SESSION_COOKIE = "aset_session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

const sign = (body: string) => createHmac("sha256", env.sessionSecret()).update(body).digest("base64url");

export function encodeSession(userId: string, role: string) {
  const body = Buffer.from(JSON.stringify({ u: userId, r: role, e: Date.now() + MAX_AGE * 1000 })).toString("base64url");
  return `${body}.${sign(body)}`;
}

export function decodeSession(value: string | undefined): SessionPayload | null {
  if (!value) return null;
  const [body, mac] = value.split(".");
  if (!body || !mac) return null;
  const a = Buffer.from(sign(body)), b = Buffer.from(mac);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString()) as SessionPayload;
    return p.e > Date.now() ? p : null;
  } catch { return null; }
}

export function sessionCookie(value: string | null) {
  return {
    name: SESSION_COOKIE, value: value ?? "",
    httpOnly: true, sameSite: "lax" as const, secure: env.secureCookies(), path: "/",
    maxAge: value ? MAX_AGE : 0,
  };
}

/** A short-lived signed value in its own cookie (used for the PlugNet sign-in steps). */
export function encodeSigned(data: unknown, seconds: number) {
  const body = Buffer.from(JSON.stringify({ d: data, e: Date.now() + seconds * 1000 })).toString("base64url");
  return `${body}.${sign(body)}`;
}
export function decodeSigned<T>(value: string | undefined): T | null {
  if (!value) return null;
  const [body, mac] = value.split(".");
  if (!body || !mac) return null;
  const a = Buffer.from(sign(body)), b = Buffer.from(mac);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString()) as { d: T; e: number };
    return p.e > Date.now() ? p.d : null;
  } catch { return null; }
}
export function shortCookie(name: string, value: string | null, seconds: number) {
  return { name, value: value ?? "", httpOnly: true, sameSite: "lax" as const, secure: env.secureCookies(), path: "/", maxAge: value ? seconds : 0 };
}
