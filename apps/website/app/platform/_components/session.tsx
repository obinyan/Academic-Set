"use client";
import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, ChevronRight, LogOut, Plus, UserRound, UsersRound as UsersRoundIcon } from "lucide-react";
import { addTeachingRole, getState, ROLE_HOME, ROLE_LABEL, signOut, subscribe, switchRole, type Role } from "@/lib/demo-store";

import { DEV_TOOLS as IS_DEV } from "@/lib/dev-flag";

export function useSession() {
  const [state, setState] = useState<ReturnType<typeof getState> | null>(null);
  useEffect(() => {
    const update = () => setState(getState());
    update();
    return subscribe(update);
  }, []);
  return { ready: state !== null, user: state?.user ?? null, institution: state?.institution ?? null, role: state?.role ?? null };
}

/** Which sign-in option each workspace belongs to, so a redirect opens the right form. */
const SIGN_IN_AS: Record<Role, string> = {
  admin: "staff&staffRole=admin",
  "year-admin": "staff&staffRole=year-admin",
  "exam-board": "staff&staffRole=exam-board",
  "class-teacher": "teacher",
  "subject-teacher": "teacher",
  guardian: "guardian",
  student: "student",
};

/**
 * Keeps each workspace for the people allowed in it.
 * In development (`pnpm dev`) everything stays open so the team can browse freely.
 */
export function RoleGate({ role, children }: { role: Role; children: ReactNode }) {
  const router = useRouter();
  const { ready, user, role: activeRole } = useSession();
  const allowed = !!user && user.roles.includes(role);

  useEffect(() => {
    if (ready && !allowed && !IS_DEV) router.replace(`/platform/sign-in?as=${SIGN_IN_AS[role]}`);
  }, [ready, allowed, role, router]);

  useEffect(() => {
    // Opening a workspace you have access to makes it your active role.
    if (ready && allowed && activeRole !== role) switchRole(role);
  }, [ready, allowed, activeRole, role]);

  if (IS_DEV) {
    return <>
      {ready && !allowed && <div className="dev-banner">Developer preview: you're viewing the {ROLE_LABEL[role]} workspace without signing in. Real users are sent to sign-in.</div>}
      {children}
    </>;
  }
  if (!ready || !allowed) return <div className="gate-wait">Checking access…</div>;
  return <>{children}</>;
}

export function UserChip() {
  const router = useRouter();
  const { user, institution, role } = useSession();
  const [open, setOpen] = useState(false);
  return <div className="user-menu">
    <button type="button" className="user-chip role-user" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Account menu">
      <span className="user-avatar"><UserRound /></span>
      {user && <span className="user-chip-name"><b>{user.name}</b><small>{role ? ROLE_LABEL[role] : ""}</small></span>}
      <ChevronRight />
    </button>
    {open && <div className="user-menu-pop">
      {user ? <>
        <p><b>{user.name}</b><small>{user.email}</small>{institution && <small>{institution.name} · {institution.code}</small>}</p>
        {role && <a href={`/platform/${role}/profile`}><UserRound /> Profile & password</a>}
        <button type="button" onClick={() => { signOut(); router.push("/platform/sign-in"); }}><LogOut /> Sign out</button>
      </> : <>
        <p><small>Not signed in</small></p>
        <a href="/platform/sign-in">Go to sign in</a>
      </>}
    </div>}
  </div>;
}

/** Class teacher ⇄ subject teacher. Shows "add" when the teacher only has one of the two. */
export function TeachingSwitch({ current }: { current: "class-teacher" | "subject-teacher" }) {
  const router = useRouter();
  const { user } = useSession();
  const other = current === "class-teacher" ? "subject-teacher" : "class-teacher";
  const hasOther = !!user && user.roles.includes(other);
  const otherLabel = ROLE_LABEL[other].toLowerCase();
  const [confirming, setConfirming] = useState(false);

  // Only a teacher in this workspace can add the other one (not someone previewing it in development).
  if (!user || hasOther || !user.roles.includes(current)) {
    return <div className="role-workspace-switch">
      <span>Switch workspace</span>
      <a href={ROLE_HOME[other]} onClick={() => { if (user) switchRole(other); }}><ArrowLeftRight /><span>{ROLE_LABEL[other]}</span></a>
    </div>;
  }
  return <div className="role-workspace-switch">
    <span>Also a {otherLabel}?</span>
    {!confirming
      ? <button type="button" onClick={() => setConfirming(true)}><Plus /><span>Add {otherLabel} workspace</span></button>
      : <div className="switch-confirm">
          <small>This adds a {otherLabel} workspace to your account. You can switch between both.</small>
          <div>
            <button type="button" className="switch-yes" onClick={() => { if (addTeachingRole(other)) router.push(ROLE_HOME[other]); }}>Add it</button>
            <button type="button" onClick={() => setConfirming(false)}>Cancel</button>
          </div>
        </div>}
  </div>;
}

/** "Good morning, <name>". Uses the viewer's clock, so it renders after mount. */
export function Greeting() {
  const { user } = useSession();
  const [part, setPart] = useState<string | null>(null);
  useEffect(() => {
    const h = new Date().getHours();
    setPart(h < 12 ? "morning" : h < 17 ? "afternoon" : "evening");
  }, []);
  return <>{part ? `Good ${part}` : "Welcome"}{user ? `, ${user.name}` : ""}</>;
}

const YEAR_KEY = "aset-selected-year";
const YEAR_EVENT = "aset-selected-year-change";

/** The year a year admin is currently viewing. Only years the general admin granted are allowed. */
export function useSelectedYear() {
  const { user } = useSession();
  const years = user?.yearGroups ?? [];
  const [stored, setStored] = useState<string | null>(null);
  useEffect(() => {
    const read = () => { try { setStored(window.sessionStorage.getItem(YEAR_KEY)); } catch { /* ignore */ } };
    read();
    window.addEventListener(YEAR_EVENT, read);
    return () => window.removeEventListener(YEAR_EVENT, read);
  }, []);
  const year = stored && years.includes(stored) ? stored : years[0] ?? null;
  const setYear = (y: string) => {
    try { window.sessionStorage.setItem(YEAR_KEY, y); } catch { /* ignore */ }
    window.dispatchEvent(new Event(YEAR_EVENT));
  };
  return { year, years, setYear };
}

export function YearSelect() {
  const { year, years, setYear } = useSelectedYear();
  return <label className="year-select">
    <UsersRoundIcon />
    {years.length > 1
      ? <select value={year ?? ""} onChange={(e) => setYear(e.target.value)} aria-label="Year">{years.map((y) => <option key={y} value={y}>{y}</option>)}</select>
      : <b>{year ?? "No year assigned"}</b>}
  </label>;
}

export function SelectedYearText({ suffix = "" }: { suffix?: string }) {
  const { year } = useSelectedYear();
  return <>{year ?? "Your year"}{suffix}</>;
}
