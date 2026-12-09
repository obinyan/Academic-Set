"use client";
import { useState, type FormEvent } from "react";
import { CalendarCheck, Copy, KeyRound, Layers3, Plus, Power, RefreshCw, ShieldCheck, Trash2, UserPlus, UserRound, UsersRound, X } from "lucide-react";
import { createStaffAccount, grantYearAccess, institutionUsers, regenerateAccessCode, removeUser, revokeYearAccess, ROLE_LABEL, setAccessCodeActive, type User } from "@/lib/demo-store";
import { useSession } from "../_components/session";
import { EmptyState, Metric, PanelHead } from "../_components/role-dashboard";
import { Count } from "../_components/tools";
import { FeatureGate, PlanLabel } from "../_components/plan-tools";
import { AttendanceValue } from "../_components/attendance-tools";

type Created = { user: User; password: string; institutionCode: string };
const copy = (text: string) => { navigator.clipboard?.writeText(text).catch(() => {}); };
const isTeacher = (u: User) => u.roles.some((r) => r === "class-teacher" || r === "subject-teacher");

function useAdmin() {
  const { user, institution } = useSession();
  const ok = !!institution && !!user?.roles.includes("admin");
  const people = ok ? institutionUsers(institution!.id) : [];
  return { ok, user, institution, people };
}

export function InstitutionBadge() {
  const { institution } = useSession();
  return <><b>{institution?.name ?? "Your institution"}</b><span className="badge-row"><small className="badge-pill">General admin</small><PlanLabel /></span></>;
}

export function AdminMetrics() {
  const { ok, people } = useAdmin();
  const n = (v: number) => (ok ? v : "—");
  return <div className="role-metrics-grid four">
    <Metric icon={UsersRound} label="Students" value={n(people.filter((u) => u.roles.includes("student")).length)} />
    <Metric icon={UserRound} label="Staff" value={n(people.filter((u) => !u.roles.includes("student")).length)} />
    <Metric icon={CalendarCheck} label="Attendance" value={ok ? <AttendanceValue of="institution-week" /> : "—"} />
    <Metric icon={Layers3} label="Active classes" value={ok ? <Count of="classes" /> : "—"} />
  </div>;
}

export function AdminManagement() {
  const { ok, user, institution, people } = useAdmin();
  const [staffRole, setStaffRole] = useState<"year-admin" | "exam-board">("year-admin");
  const [created, setCreated] = useState<Created | null>(null);
  const [error, setError] = useState("");

  if (!ok || !institution || !user) {
    return <article className="student-panel role-panel" id="access-codes"><EmptyState>No institution loaded. Sign up as an admin, or load the demo institution from the developer tools page (/dev).</EmptyState></article>;
  }

  const staff = people.filter((p) => p.roles.includes("year-admin") || p.roles.includes("exam-board"));
  const members = people.filter((p) => p.roles.includes("student") || isTeacher(p));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const result = createStaffAccount({ role: staffRole, name: String(data.get("name")), email: String(data.get("email")), yearGroup: String(data.get("yearGroup") ?? "") });
    if (!result.ok) { setError(result.error); setCreated(null); return; }
    setError("");
    setCreated(result.value);
    form.reset();
  }

  const codes = [
    { kind: "teacher" as const, label: "Teacher access code", code: institution.teacherCode, active: institution.teacherCodeActive, note: "Teachers use this to sign up as a class or subject teacher." },
    { kind: "student" as const, label: "Student access code", code: institution.studentCode, active: institution.studentCodeActive, note: "Students use this to sign up." },
  ];

  return <div className="design-grid two-wide manage-grid">
    <article className="student-panel role-panel" id="access-codes">
      <PanelHead icon={KeyRound} title="Institution & access codes" sub={`Share these so people can join ${institution.name}`} />
      <div className="code-tile main-code"><div><small>Institution code</small><b>{institution.code}</b><span>Everyone needs this to sign up and sign in.</span></div><button type="button" className="icon-btn" onClick={() => copy(institution.code)} aria-label="Copy institution code"><Copy /></button></div>
      {codes.map((c) => <div key={c.kind} className={`code-tile ${c.active ? "" : "off"}`}>
        <div><small>{c.label} {!c.active && <em>· turned off</em>}</small><b>{c.code}</b><span>{c.note}</span></div>
        <div className="code-actions">
          <button type="button" className="icon-btn" onClick={() => copy(c.code)} aria-label={`Copy ${c.label}`}><Copy /></button>
          <button type="button" className="icon-btn" onClick={() => regenerateAccessCode(c.kind)} aria-label={`New ${c.label}`} title="Replace with a new code (the old one stops working)"><RefreshCw /></button>
          <button type="button" className="icon-btn" onClick={() => setAccessCodeActive(c.kind, !c.active)} aria-label={c.active ? "Turn off" : "Turn on"} title={c.active ? "Turn off sign-ups with this code" : "Turn sign-ups back on"}><Power /></button>
        </div>
      </div>)}
    </article>

    <article className="student-panel role-panel" id="staff">
      <PanelHead icon={UserPlus} title="Create staff account" sub="Year admins and exam board members can’t sign up. You create their login." />
      <FeatureGate feature="year-admins" title="Year admins and the exam board">
      <form className="admin-form" onSubmit={submit}>
        <div className="access-segment small" role="radiogroup" aria-label="Staff role">
          {(["year-admin", "exam-board"] as const).map((r) => <button type="button" role="radio" aria-checked={staffRole === r} key={r} className={staffRole === r ? "active" : ""} onClick={() => setStaffRole(r)}>{ROLE_LABEL[r]}</button>)}
        </div>
        <label>Full name<input name="name" placeholder="Staff member’s name" required /></label>
        <label>Email<input name="email" type="email" placeholder="name@institution.org" required /></label>
        {staffRole === "year-admin" && <label>Year / level they manage<input name="yearGroup" placeholder="e.g. Year 10, JSS 2, 200 Level" required /></label>}
        <button type="submit" className="role-primary-action">Create {ROLE_LABEL[staffRole].toLowerCase()} account</button>
        {error && <p className="auth-status">{error}</p>}
      </form>
      </FeatureGate>
      {created && <div className="credential-box" role="status">
        <b>Account created. Share these login details with {created.user.name}:</b>
        <dl><dt>Sign in as</dt><dd>Staff & Admin → {ROLE_LABEL[created.user.roles[0]]}</dd><dt>Institution code</dt><dd><code>{created.institutionCode}</code></dd><dt>Email</dt><dd><code>{created.user.email}</code></dd><dt>Temporary password</dt><dd><code>{created.password}</code></dd></dl>
        <small>The password is only shown once.</small>
        <button type="button" className="dev-secondary" onClick={() => copy(`A-set sign in\nSign in as: Staff & Admin → ${ROLE_LABEL[created.user.roles[0]]}\nInstitution code: ${created.institutionCode}\nEmail: ${created.user.email}\nTemporary password: ${created.password}`)}><Copy /> Copy details</button>
      </div>}
    </article>

    <article className="student-panel role-panel admin-wide" id="staff-list">
      <PanelHead icon={ShieldCheck} title="Staff accounts" sub="Year admins and exam board members. Only you can give a year admin access to more years." />
      {staff.length ? <div className="role-table-wrap"><table className="role-table">
        <thead><tr><th>Name</th><th>Role</th><th>Email</th><th>Year access</th><th></th></tr></thead>
        <tbody>{staff.map((u) => <tr key={u.id}>
          <td><b>{u.name}</b></td><td>{u.roles.map((r) => ROLE_LABEL[r]).join(" + ")}</td><td>{u.email}</td>
          <td>{u.roles.includes("year-admin") ? <YearAccess user={u} /> : "All (exam board)"}</td>
          <td><button type="button" className="icon-btn" aria-label={`Remove ${u.name}`} title="Remove account" onClick={() => removeUser(u.id)}><Trash2 /></button></td>
        </tr>)}</tbody>
      </table></div> : <EmptyState>No staff accounts yet.</EmptyState>}
    </article>

    <article className="student-panel role-panel admin-wide" id="people">
      <PanelHead icon={UsersRound} title="Teachers & students" sub="Everyone who joined with an access code" />
      {members.length ? <div className="role-table-wrap"><table className="role-table">
        <thead><tr><th>Name</th><th>Role</th><th>Email</th><th></th></tr></thead>
        <tbody>{members.map((u) => <tr key={u.id}>
          <td><b>{u.name}</b></td><td>{u.roles.map((r) => ROLE_LABEL[r]).join(" + ")}</td><td>{u.email}</td>
          <td><button type="button" className="icon-btn" aria-label={`Remove ${u.name}`} title="Remove account" onClick={() => removeUser(u.id)}><Trash2 /></button></td>
        </tr>)}</tbody>
      </table></div> : <EmptyState>No teachers or students have joined yet. Share your access codes to get started.</EmptyState>}
    </article>
  </div>;
}

function YearAccess({ user }: { user: User }) {
  const [adding, setAdding] = useState(false);
  const [value, setValue] = useState("");
  const years = user.yearGroups ?? [];
  return <div className="year-chips">
    {years.map((y, i) => <span key={y} className="year-chip">{y}{i > 0 && <button type="button" aria-label={`Remove ${y} access`} onClick={() => revokeYearAccess(user.id, y)}><X /></button>}</span>)}
    {adding
      ? <form onSubmit={(e) => { e.preventDefault(); grantYearAccess(user.id, value); setValue(""); setAdding(false); }}>
          <input autoFocus value={value} onChange={(e) => setValue(e.target.value)} placeholder="e.g. Year 11" aria-label="Year to add" />
          <button type="submit">Add</button>
        </form>
      : <button type="button" className="year-add" onClick={() => setAdding(true)}><Plus /> Add year</button>}
  </div>;
}
