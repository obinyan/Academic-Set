import "server-only";
import { randomUUID, scryptSync, randomBytes, timingSafeEqual } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "./env";
import { sql } from "./db";

/** Sign-in accounts (email + password). A-set never stores passwords itself in Supabase mode. */
export type AuthAdapter = {
  createUser(email: string, password: string): Promise<string>;
  verifyPassword(email: string, password: string): Promise<string | null>;
  updatePassword(authId: string, password: string): Promise<void>;
  updateEmail(authId: string, email: string): Promise<void>;
  deleteUser(authId: string): Promise<void>;
};

// ---- Supabase Auth ----
let admin: SupabaseClient | null = null;
const adminClient = () => (admin ??= createClient(env.supabaseUrl(), env.supabaseServiceKey(), { auth: { persistSession: false, autoRefreshToken: false } }));

const supabaseAuth: AuthAdapter = {
  async createUser(email, password) {
    const { data, error } = await adminClient().auth.admin.createUser({ email, password, email_confirm: true });
    if (error || !data.user) throw new Error(error?.message ?? "Could not create the account.");
    return data.user.id;
  },
  async verifyPassword(email, password) {
    // A throwaway client, so no session is kept on the server.
    const c = createClient(env.supabaseUrl(), env.supabaseAnonKey(), { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await c.auth.signInWithPassword({ email, password });
    if (error || !data.user) return null;
    return data.user.id;
  },
  async updatePassword(authId, password) {
    const { error } = await adminClient().auth.admin.updateUserById(authId, { password });
    if (error) throw new Error(error.message);
  },
  async updateEmail(authId, email) {
    const { error } = await adminClient().auth.admin.updateUserById(authId, { email, email_confirm: true });
    if (error) throw new Error(error.message);
  },
  async deleteUser(authId) {
    const { error } = await adminClient().auth.admin.deleteUser(authId);
    if (error && !/not found/i.test(error.message)) throw new Error(error.message);
  },
};

// ---- Local (testing only): scrypt hashes in the local_auth table ----
const hash = (pw: string) => { const salt = randomBytes(16); return `${salt.toString("hex")}:${scryptSync(pw, salt, 64).toString("hex")}`; };
const check = (pw: string, stored: string) => {
  const [salt, h] = stored.split(":");
  const a = scryptSync(pw, Buffer.from(salt, "hex"), 64), b = Buffer.from(h, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
};
const localAuth: AuthAdapter = {
  async createUser(email, password) {
    const id = randomUUID();
    await sql()`insert into local_auth (auth_id, email, password_hash) values (${id}, ${email.toLowerCase()}, ${hash(password)})`;
    return id;
  },
  async verifyPassword(email, password) {
    const [row] = await sql()`select auth_id, password_hash from local_auth where email = ${email.toLowerCase()}`;
    return row && check(password, row.password_hash) ? (row.auth_id as string) : null;
  },
  async updatePassword(authId, password) { await sql()`update local_auth set password_hash = ${hash(password)} where auth_id = ${authId}`; },
  async updateEmail(authId, email) { await sql()`update local_auth set email = ${email.toLowerCase()} where auth_id = ${authId}`; },
  async deleteUser(authId) { await sql()`delete from local_auth where auth_id = ${authId}`; },
};

export const auth = (): AuthAdapter => (env.authProvider() === "local" ? localAuth : supabaseAuth);
