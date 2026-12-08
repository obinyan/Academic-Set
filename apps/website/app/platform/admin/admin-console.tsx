"use client";
import { useMemo, useState, type FormEvent } from "react";
import { Copy, KeyRound, Power, RefreshCw, ShieldCheck, Trash2, UserPlus, UsersRound } from "lucide-react";
import { createStaffAccount, institutionUsers, regenerateAccessCode, removeUser, ROLE_LABEL, setAccessCodeActive, type User } from "@/lib/demo-store";
import { useSession } from "../_components/session";
import { EmptyState } from "../_components/role-dashboard";

type Created = { user: User; password: string; institutionCode: string };

function copy(text: string) {
  navigator.clipboard?.writeText(text).catch(() => {});
}

export default function AdminConsole() {
  const { user, institution } = useSession();
  const [staffRole, setStaffRole] = useState<"year-admin" | "exam-board">("year-admin");
  const [created, setCreated] = useState<Created | null>(null);
  const [error, setError] = useState("");

  const people = useMemo(() => (institution ? institutionUsers(institution.id) : []),
    // re-read whenever the session state object changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [institution, user]);

  if (!institution || !user?.roles.includes("admin")) {
    return <article className="student-panel role-panel"><EmptyState>No institution loaded. Sign up as an admin, or load the demo institution from the developer tools page (/dev).</EmptyState></article>;
  }

  const staff = people.filter((p) => p.roles.includes("year-admin") || p.roles.includes("exam-board"));
  const members = people.filter((p) => p.roles.some((r) => r === "student" || r === "class-teacher" || r === "subject-teacher"));
  const count = (pred: (u: User) => boolean) => people.filter(pred).length;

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

  return <>
    <div className="role-metrics-grid admin-metrics">
      <article className="student-panel role-metric"><span className="panel-icon icon-lavender"><UsersRound /></span><div><p>Students</p><strong>{count((u) => u.roles.includes("student"))}</strong></div></article>
      <article className="student-panel role-metric"><span className="panel-icon icon-lavender"><UsersRound /></span><div><p>Teachers</p><strong>{count((u) => u.roles.some((r) => r === "class-teacher" || r === "subject-teacher"))}</strong></div></article>
      <article className="student-panel role-metric"><span className="panel-icon icon-lavender"><ShieldCheck /></span><div><p>Staff accounts</p><strong>{staff.length}</strong></div></article>
    </div>

    <div className="role-dashboard-grid admin-grid">
      <article className="student-panel role-panel" id="access-codes">
        <div className="panel-heading"><span className="panel-icon icon-lavender"><KeyRound /></span><div><h2>Institution & access codes</h2><p>Share these so people can join {institution.name}</p></div></div>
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
        <div className="panel-heading"><span className="panel-icon icon-lilac"><UserPlus /></span><div><h2>Create staff account</h2><p>Year admins and exam board members can’t sign up. You create their login.</p></div></div>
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
        {created && <div className="credential-box" role="status">
          <b>Account created. Share these login details with {created.user.name}:</b>
          <dl><dt>Sign in as</dt><dd>Staff & Admin → {ROLE_LABEL[created.user.roles[0]]}</dd><dt>Institution code</dt><dd><code>{created.institutionCode}</code></dd><dt>Email</dt><dd><code>{created.user.email}</code></dd><dt>Temporary password</dt><dd><code>{created.password}</code></dd></dl>
          <small>The password is only shown once.</small>
          <button type="button" className="dev-secondary" onClick={() => copy(`A-set sign in\nSign in as: Staff & Admin → ${ROLE_LABEL[created.user.roles[0]]}\nInstitution code: ${created.institutionCode}\nEmail: ${created.user.email}\nTemporary password: ${created.password}`)}><Copy /> Copy details</button>
        </div>}
      </article>

      <article className="student-panel role-panel admin-wide" id="staff-list">
        <div className="panel-heading"><span className="panel-icon icon-lavender"><ShieldCheck /></span><div><h2>Staff accounts</h2><p>Year admins and exam board members</p></div></div>
        <PeopleTable rows={staff} empty="No staff accounts yet." selfId={user.id} showYear />
      </article>

      <article className="student-panel role-panel admin-wide" id="people">
        <div className="panel-heading"><span className="panel-icon icon-lavender"><UsersRound /></span><div><h2>Teachers & students</h2><p>Everyone who joined with an access code</p></div></div>
        <PeopleTable rows={members} empty="No teachers or students have joined yet. Share your access codes to get started." selfId={user.id} />
      </article>
    </div>
  </>;
}

function PeopleTable({ rows, empty, selfId, showYear }: { rows: User[]; empty: string; selfId: string; showYear?: boolean }) {
  if (!rows.length) return <EmptyState>{empty}</EmptyState>;
  return <div className="role-table-wrap"><table className="role-table">
    <thead><tr><th>Name</th><th>Role</th><th>Email</th>{showYear && <th>Year / level</th>}<th></th></tr></thead>
    <tbody>{rows.map((u) => <tr key={u.id}>
      <td><b>{u.name}</b></td>
      <td>{u.roles.map((r) => ROLE_LABEL[r]).join(" + ")}</td>
      <td>{u.email}</td>
      {showYear && <td>{u.yearGroup ?? "—"}</td>}
      <td>{u.id !== selfId && <button type="button" className="icon-btn" aria-label={`Remove ${u.name}`} title="Remove account" onClick={() => removeUser(u.id)}><Trash2 /></button>}</td>
    </tr>)}</tbody>
  </table></div>;
}
