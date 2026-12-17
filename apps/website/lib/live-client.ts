// Live mode in the browser: keeps a copy of the server's data, runs each action straight away on
// that copy (so the page responds instantly), then sends the same action to the server, which
// checks it against the database and has the final word. Demo mode does none of this.
import * as core from "./demo-store";
import type { Db } from "./demo-store";
import { LIVE } from "./dev-flag";

type Queued = { name: string; args: unknown[]; randoms: number[] };

let snapshot: Db | null = null;
let loaded = false;
let recording: number[] | null = null;
let wrote = false;
const queue: Queued[] = [];
let sending = false;
let refreshAgain = false;

const emit = () => window.dispatchEvent(new Event(core.STORE_CHANGE_EVENT));

const liveDriver: core.StoreDriver = {
  read: () => (snapshot ? structuredClone(snapshot) : core.emptyDb()),
  write: (db) => { snapshot = structuredClone(db); wrote = true; emit(); },
  random: () => { const v = Math.random(); recording?.push(v); return v; },
  ready: () => loaded,
};

function toast(text: string) {
  const el = document.createElement("div");
  el.className = "live-toast"; el.setAttribute("role", "status"); el.textContent = text;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 6000);
}

/** Fetch the latest data from the server (skipped while changes are still being sent). */
export async function refresh() {
  if (!LIVE) return;
  if (sending || queue.length) { refreshAgain = true; return; }
  try {
    const res = await fetch("/api/snapshot", { cache: "no-store", credentials: "same-origin" });
    if (!res.ok) throw new Error(String(res.status));
    const { db } = (await res.json()) as { db: Db | null };
    if (sending || queue.length) { refreshAgain = true; return; }
    snapshot = db ? core.normaliseDb(db) : null;
    loaded = true;
    emit();
  } catch {
    if (!loaded) { loaded = true; emit(); }
  }
}

async function post(item: Queued) {
  const res = await fetch("/api/action", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify(item) });
  const body = (await res.json().catch(() => ({}))) as { result?: unknown; error?: string };
  return { status: res.status, ...body };
}

async function drain() {
  if (sending) return;
  sending = true;
  while (queue.length) {
    const item = queue.shift()!;
    try {
      const out = await post(item);
      const r = out.result as { ok?: boolean; error?: string } | undefined;
      if (out.error) toast(out.status === 401 ? "You’ve been signed out. Please sign in again." : `Not saved: ${out.error}`);
      else if (r && r.ok === false && r.error) toast(`Not saved: ${r.error}`);
    } catch {
      toast("Not saved: no connection. Check your internet and try again.");
    }
  }
  sending = false;
  refreshAgain = false;
  await refresh();
}

const failed = (r: unknown) => r === false || r === null || (typeof r === "object" && r !== null && "ok" in r && (r as { ok: boolean }).ok === false);

/** Wrap a data-changing function: run it here, then send it to the server. */
export function act<F extends (...args: never[]) => unknown>(name: string, fn: F): F {
  if (!LIVE) return fn;
  return ((...args: Parameters<F>) => {
    recording = []; wrote = false;
    const randoms: number[] = recording;
    let result: unknown;
    try { result = fn(...args); } finally { recording = null; }
    if (wrote && !failed(result)) { queue.push({ name, args: args as unknown[], randoms }); void drain(); }
    return result;
  }) as F;
}

/**
 * Actions that need the server first (signing in or up, passwords, invite codes, licence keys):
 * the browser doesn't hold the data to decide, so wait for the server's answer.
 */
export async function serverAction<T>(name: string, ...args: unknown[]): Promise<T> {
  if (!LIVE) return (core as unknown as Record<string, (...a: unknown[]) => T>)[name](...args);
  await new Promise<void>((resolve) => { const wait = () => (sending || queue.length ? setTimeout(wait, 50) : resolve()); wait(); });
  try {
    const out = await post({ name, args, randoms: [] });
    if (out.error) return { ok: false, error: out.error } as T;
    await refresh();
    return out.result as T;
  } catch {
    return { ok: false, error: "No connection. Check your internet and try again." } as T;
  }
}

if (LIVE && typeof window !== "undefined") {
  core.setStoreDriver(liveDriver);
  void refresh();
  // Until live updates arrive (phase 3), check for changes from others regularly and when you come back.
  window.setInterval(() => { if (document.visibilityState === "visible") void refresh(); }, 20_000);
  window.addEventListener("focus", () => void refresh());
}
