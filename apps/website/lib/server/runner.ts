import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";
import { randomBytes } from "node:crypto";
import * as core from "@/lib/demo-store";
import type { Db, Role } from "@/lib/demo-store";
import { COLLECTIONS, COLLECTION_NAMES, type CollectionName } from "@/lib/collections";
import { ACTION_NAMES } from "@/lib/action-names";
import type postgres from "postgres";
import { sql } from "./db";
import { auth } from "./auth";

/*
 * Runs one A-set action against the database.
 * The same function the browser already ran (lib/demo-store.ts) runs again here on the real data,
 * so the server decides. Steps: lock the institution → load its data → run → check the changes
 * stay inside that institution → save → create/update sign-in accounts → commit.
 */

type Ctx = { db: Db; written: boolean; randoms: number[] };
const als = new AsyncLocalStorage<Ctx>();
const cryptoRandom = () => randomBytes(6).readUIntBE(0, 6) / 2 ** 48;

let installed = false;
function installDriver() {
  if (installed) return;
  core.setStoreDriver({
    read: () => { const c = als.getStore(); return c ? structuredClone(c.db) : core.emptyDb(); },
    write: (db) => { const c = als.getStore(); if (c) { c.db = structuredClone(db); c.written = true; } },
    // Ids and codes: replay the random numbers the browser used, so both sides create the same ids.
    random: () => { const c = als.getStore(); const v = c?.randoms.shift(); return typeof v === "number" && v >= 0 && v < 1 ? v : cryptoRandom(); },
    ready: () => true,
    now: () => Date.now(),
  });
  installed = true;
}

/** Actions anyone may call without being signed in. */
const PUBLIC = new Set(["signUpAdmin", "signUpWithCode", "signUpGuardian", "signIn"]);
/** Only the listed actions can be called (see lib/action-names.ts). */
export function isAllowedAction(name: string) {
  return ACTION_NAMES.has(name) && Object.prototype.hasOwnProperty.call(core, name) && typeof (core as Record<string, unknown>)[name] === "function";
}

export class ActionError extends Error { constructor(message: string, public status = 400) { super(message); } }

// ---------- loading ----------

type Tx = postgres.TransactionSql;

const unionFor = (where: string) => COLLECTION_NAMES.map((c) => `select '${c}' as c, data from public.${COLLECTIONS[c]} where ${where}`).join(" union all ");

/** All records of one institution (plus extra users/licence keys needed for a few checks). */
async function loadInstitution(tx: Tx, institutionId: string | null, extra?: { email?: string; licenceKey?: string }) {
  const db = core.emptyDb();
  const add = (rows: { c: string; data: unknown }[]) => { for (const r of rows) (db[r.c as CollectionName] as unknown[]).push(r.data); };
  if (institutionId) add(await tx.unsafe(unionFor("institution_id = $1"), [institutionId]) as never);
  if (extra?.email) add(await tx`select 'users' as c, data from users where lower(data->>'email') = lower(${extra.email}) and institution_id <> ${institutionId ?? ""}` as never);
  // (Keys already loaded with the institution are skipped; at sign-up nothing is loaded yet, so unused keys must be found.)
  if (extra?.licenceKey) add(await tx`select 'licenceKeys' as c, data from licence_keys where lower(id) = lower(${extra.licenceKey.trim()}) and (${institutionId ?? null}::text is null or institution_id <> ${institutionId ?? ""})` as never);
  return core.normaliseDb(db);
}

async function institutionByCode(code: string) {
  const [row] = await sql()`select id from institutions where lower(data->>'code') = lower(${String(code ?? "").trim()})`;
  return (row?.id as string | undefined) ?? null;
}

async function userById(userId: string) {
  const [row] = await sql()`select data from users where id = ${userId}`;
  return (row?.data as core.User | undefined) ?? null;
}

// ---------- saving ----------

const rowId = (c: CollectionName, r: Record<string, unknown>) => String(c === "licenceKeys" ? r.key : r.id);
const rowInstitution = (c: CollectionName, r: Record<string, unknown>) =>
  String(c === "institutions" ? r.id : c === "licenceKeys" ? r.usedBy ?? "" : r.institutionId ?? "");

type AuthOp = { kind: "create"; userId: string; email: string; password: string } | { kind: "password"; userId: string; password: string } | { kind: "email"; userId: string; email: string } | { kind: "delete"; userId: string };

async function save(tx: Tx, before: Db, after: Db, allowed: Set<string>): Promise<AuthOp[]> {
  const ops: AuthOp[] = [];
  for (const c of COLLECTION_NAMES) {
    const table = COLLECTIONS[c];
    const prev = new Map((before[c] as Record<string, unknown>[]).map((r) => [rowId(c, r), r]));
    const next = new Map<string, Record<string, unknown>>();
    for (const r of after[c] as Record<string, unknown>[]) {
      const id = rowId(c, r);
      if (next.has(id)) throw new ActionError("That change could not be saved (duplicate record).");
      next.set(id, r);
    }
    for (const [id, r] of next) {
      const old = prev.get(id);
      let data = r;
      if (c === "users") {
        const { password, ...rest } = r as Record<string, unknown> & { password?: string };
        data = rest;
        const was = old as (core.User & { password?: string }) | undefined;
        if (password && password !== was?.password) ops.push(was ? { kind: "password", userId: id, password } : { kind: "create", userId: id, email: String(r.email), password });
        if (was && String(was.email).toLowerCase() !== String(r.email).toLowerCase()) ops.push({ kind: "email", userId: id, email: String(r.email) });
        if (!was && !password) throw new ActionError("New accounts need a password.");
      }
      const oldData = old && c === "users" ? (({ password: _p, ...rest }) => rest)(old as Record<string, unknown> & { password?: string }) : old;
      if (old && JSON.stringify(oldData) === JSON.stringify(data)) continue;
      const inst = rowInstitution(c, r);
      if (!allowed.has(inst)) throw new ActionError("That change reaches outside your institution.", 403);
      const rows = c === "licenceKeys"
        ? await tx`insert into licence_keys (id, institution_id, data) values (${id}, ${inst}, ${tx.json(data as never)})
                   on conflict (id) do update set data = excluded.data, institution_id = excluded.institution_id, updated_at = now()
                   where licence_keys.institution_id = excluded.institution_id or licence_keys.institution_id = '' returning id`
        : await tx.unsafe(`insert into public.${table} (id, institution_id, data) values ($1, $2, $3)
                   on conflict (id) do update set data = excluded.data, updated_at = now()
                   where ${table}.institution_id = excluded.institution_id returning id`, [id, inst, data as never]);
      if (!rows.length) throw new ActionError("That change could not be saved. Please try again.", 409);
    }
    for (const [id, r] of prev) {
      if (next.has(id)) continue;
      const inst = rowInstitution(c, r);
      if (!allowed.has(inst)) throw new ActionError("That change reaches outside your institution.", 403);
      await tx.unsafe(`delete from public.${table} where id = $1 and institution_id = $2`, [id, inst]);
      if (c === "users") ops.push({ kind: "delete", userId: id });
    }
  }
  return ops;
}

/** Submit tests whose time has run out (see closeExpiredAttempts) and save that, before anything else. */
async function closeExpired(tx: Tx, db: Db, institutionId: string | null): Promise<Db> {
  if (!institutionId || !db.attempts.some((t) => !t.submittedAt)) return db;
  const fixed = structuredClone(db);
  const changed = als.run({ db: fixed, written: false, randoms: [] }, () => core.closeExpiredAttempts(fixed));
  if (!changed) return db;
  await save(tx, db, fixed, new Set([institutionId]));
  return fixed;
}

// ---------- running ----------

export type RunInput = {
  name: string; args: unknown[]; randoms?: number[]; session: { userId: string; role: string } | null;
  /** A PlugNet person finishing sign-up (from the signed aset_plugnet_pending cookie). */
  plugnet?: { sub: string; email: string } | null;
};
export type RunOutput = { result: unknown; session?: { userId: string; role: Role } | null; plugnetLinked?: boolean };
const SIGN_UPS = new Set(["signUpAdmin", "signUpWithCode", "signUpGuardian"]);

const arg0 = (args: unknown[]) => (args[0] ?? {}) as Record<string, string>;

export async function runAction({ name, args, randoms = [], session, plugnet }: RunInput): Promise<RunOutput> {
  installDriver();
  if (!isAllowedAction(name)) throw new ActionError("Unknown action.", 404);
  if (!Array.isArray(args) || args.length > 6 || JSON.stringify(args).length > 500_000) throw new ActionError("Request too large.", 413);
  if (!Array.isArray(randoms) || randoms.length > 5000) throw new ActionError("Request too large.", 413);

  // Who is asking, and which institution the action runs in.
  let me: core.User | null = null;
  if (session) {
    me = await userById(session.userId);
    if (!me) session = null;
  }
  if (!session && !PUBLIC.has(name)) throw new ActionError("Please sign in again.", 401);

  let institutionId: string | null = me?.institutionId ?? null;
  let extra: { email?: string; licenceKey?: string } | undefined;
  const input = arg0(args);
  if (name === "signUpAdmin") { institutionId = null; extra = { email: input.email, licenceKey: input.licenceKey || undefined }; }
  else if (name === "signUpWithCode" || name === "signUpGuardian" || name === "signIn") {
    institutionId = await institutionByCode(input.institutionCode);
    if (!institutionId) return { result: { ok: false, error: "We couldn't find an institution with that code." } };
    extra = { email: input.email };
  } else if (name === "applyLicenceKey") extra = { licenceKey: String(args[0] ?? "") };

  // Signing up with PlugNet: the email is the one PlugNet verified, and there's no A-set password to type.
  // A long random password is set on the sign-in account instead; the person signs in with PlugNet.
  let linkPlugnet: { sub: string; email: string } | null = null;
  if (SIGN_UPS.has(name) && plugnet && !input.password) {
    if (String(input.email ?? "").trim().toLowerCase() !== plugnet.email.toLowerCase()) throw new ActionError("Use the email from your PlugNet account.");
    args = [{ ...input, email: plugnet.email, password: `Pn!${randomBytes(24).toString("base64url")}` }, ...args.slice(1)];
    linkPlugnet = plugnet;
  }

  // Passwords never live in the database: check them with the sign-in service, then let the rules run.
  let verified: { userId: string; password: string } | null = null;
  if (name === "signIn" || name === "changePassword" || name === "signUpGuardian") {
    const email = name === "changePassword" ? me!.email : input.email;
    const password = name === "changePassword" ? String(args[0] ?? "") : input.password;
    const authId = await auth().verifyPassword(email, password);
    if (authId) {
      const [link] = await sql()`select user_id from auth_links where auth_id = ${authId}`;
      if (link) verified = { userId: link.user_id as string, password };
    }
  }

  // Stand-in for passwords we don't know: random per request, so it can never be typed in.
  const SENTINEL = `\u0000${randomBytes(24).toString("hex")}`;
  const createdAuth: string[] = [];
  try {
    return await sql().begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(hashtext(${institutionId ?? "aset:new-institution"}))`;
      const before = await closeExpired(tx, await loadInstitution(tx, institutionId, extra), institutionId);
      if (session && me) {
        const role = (me.roles.includes(session.role as Role) ? session.role : me.roles[0]) as Role;
        before.session = { userId: me.id, role };
      }
      for (const u of before.users as (core.User & { password?: string })[]) u.password = verified?.userId === u.id ? verified.password : SENTINEL;
      const ctx: Ctx = { db: structuredClone(before), written: false, randoms: [...randoms] };
      const fn = (core as unknown as Record<string, (...a: unknown[]) => unknown>)[name];
      const result = als.run(ctx, () => fn(...args));
      if (!ctx.written) return { result };

      const after = ctx.db;
      for (const u of after.users as (Omit<core.User, "password"> & { password?: string })[]) if (u.password === SENTINEL) delete u.password;
      for (const u of before.users as (Omit<core.User, "password"> & { password?: string })[]) if (u.password === SENTINEL) delete u.password;

      // Which institutions this action may touch: the caller's own, or the one being created at sign-up.
      const allowed = new Set<string>(institutionId ? [institutionId] : []);
      if (name === "signUpAdmin") {
        const fresh = after.institutions.filter((i) => !before.institutions.some((b) => b.id === i.id));
        if (fresh.length > 1) throw new ActionError("Invalid sign-up.");
        for (const i of fresh) allowed.add(i.id);
      }
      const ops = await save(tx, before, after, allowed);

      for (const op of ops) {
        if (op.kind === "create") {
          const authId = await auth().createUser(op.email, op.password);
          createdAuth.push(authId);
          await tx`insert into auth_links (user_id, auth_id, email) values (${op.userId}, ${authId}, ${op.email.toLowerCase()})`;
        } else {
          const [link] = await tx`select auth_id from auth_links where user_id = ${op.userId}`;
          if (!link) continue;
          if (op.kind === "password") await auth().updatePassword(link.auth_id, op.password);
          if (op.kind === "email") { await auth().updateEmail(link.auth_id, op.email); await tx`update auth_links set email = ${op.email.toLowerCase()} where user_id = ${op.userId}`; }
          if (op.kind === "delete") { await auth().deleteUser(link.auth_id); await tx`delete from auth_links where user_id = ${op.userId}`; }
        }
      }

      let plugnetLinked = false;
      if (linkPlugnet && (result as { ok?: boolean })?.ok) {
        const created = after.users.find((u) => u.email.toLowerCase() === linkPlugnet!.email.toLowerCase());
        if (created) {
          await tx`insert into plugnet_links (user_id, plugnet_sub, email) values (${created.id}, ${linkPlugnet.sub}, ${linkPlugnet.email.toLowerCase()})
            on conflict (user_id) do update set plugnet_sub = excluded.plugnet_sub, email = excluded.email, last_sign_in_at = now()`;
          plugnetLinked = true;
        }
      }

      const s0 = before.session, s1 = after.session;
      const sessionOut = JSON.stringify(s0) === JSON.stringify(s1) ? undefined : s1 ? { userId: s1.userId, role: s1.role } : null;
      return { result, session: sessionOut, plugnetLinked };
    }) as RunOutput;
  } catch (e) {
    // Undo sign-in accounts created before the save failed.
    for (const id of createdAuth) await auth().deleteUser(id).catch(() => {});
    if (e instanceof ActionError) throw e;
    if ((e as { code?: string }).code === "23505") throw new ActionError("That email or code is already in use.", 409);
    throw e;
  }
}

// ---------- reading ----------

/** Everything the signed-in person may see (filtered in visibility.ts). */
export async function loadForSession(session: { userId: string; role: string }) {
  installDriver();
  const me = await userById(session.userId);
  if (!me) return null;
  const db = await sql().begin(async (tx) => {
    const loaded = await loadInstitution(tx, me.institutionId);
    if (!loaded.attempts.some((t) => !t.submittedAt)) return loaded;
    await tx`select pg_advisory_xact_lock(hashtext(${me.institutionId}))`;
    return closeExpired(tx, await loadInstitution(tx, me.institutionId), me.institutionId);
  });
  const role = (me.roles.includes(session.role as Role) ? session.role : me.roles[0]) as Role;
  db.session = { userId: me.id, role };
  return { db, me, role };
}

/** Run read-only rule helpers (which look up data through the store) against a loaded copy. */
export function withDb<T>(db: Db, fn: () => T): T {
  installDriver();
  return als.run({ db, written: false, randoms: [] }, fn);
}

// ---------- the exam fast path ----------

/** Called many times during a test: they load only the one sitting, not the whole institution. */
export const EXAM_ACTIONS = new Set(["saveAnswer", "attemptHeartbeat", "logIncident"]);

export async function runExamAction({ name, args, session }: RunInput): Promise<{ result: unknown }> {
  installDriver();
  if (!EXAM_ACTIONS.has(name) || !isAllowedAction(name)) throw new ActionError("Unknown action.", 404);
  if (!session) throw new ActionError("Please sign in again.", 401);
  if (!Array.isArray(args) || args.length > 3 || JSON.stringify(args).length > 20_000) throw new ActionError("Request too large.", 413);
  const me = await userById(session.userId);
  if (!me) throw new ActionError("Please sign in again.", 401);
  const attemptId = String(args[0] ?? "");
  return sql().begin(async (tx) => {
    // Same lock as every other change in this institution, so nothing is overwritten; held only for a moment.
    await tx`select pg_advisory_xact_lock(hashtext(${me.institutionId}))`;
    const [t] = await tx`select data from attempts where id = ${attemptId} and institution_id = ${me.institutionId}`;
    if (!t) return { result: false };
    const attempt = t.data as core.Attempt;
    const [a] = await tx`select data from assessments where id = ${attempt.assessmentId} and institution_id = ${me.institutionId}`;
    if (!a) return { result: false };
    const incidents = await tx`select data from incidents where institution_id = ${me.institutionId} and data->>'attemptId' = ${attemptId}`;
    const before = core.emptyDb();
    before.users = [me];
    before.attempts = [attempt];
    before.assessments = [a.data as core.Assessment];
    before.incidents = incidents.map((r) => r.data as core.Incident);
    const role = (me.roles.includes(session.role as Role) ? session.role : me.roles[0]) as Role;
    before.session = { userId: me.id, role };
    const ctx: Ctx = { db: structuredClone(before), written: false, randoms: [] };
    const fn = (core as unknown as Record<string, (...a: unknown[]) => unknown>)[name];
    const result = als.run(ctx, () => fn(...args));
    if (ctx.written) {
      // Only the sitting and its incidents can change here; anything else is refused.
      const after = ctx.db;
      if (after.users.length !== 1 || JSON.stringify(after.users[0]) !== JSON.stringify(me) || after.assessments.length !== 1 || JSON.stringify(after.assessments[0]) !== JSON.stringify(before.assessments[0]) || after.attempts.length !== 1)
        throw new ActionError("That change could not be saved.");
      for (const c of COLLECTION_NAMES) if (!["users", "attempts", "assessments", "incidents"].includes(c) && (after[c] as unknown[]).length) throw new ActionError("That change could not be saved.");
      await save(tx, before, after, new Set([me.institutionId]));
    }
    return { result };
  }) as Promise<{ result: unknown }>;
}
