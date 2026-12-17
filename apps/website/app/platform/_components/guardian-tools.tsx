"use client";
// Parent/guardian access (admin-controlled) and the notice board.
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { BarChart3, CalendarCheck, Check, Copy, HeartHandshake, Lock, Megaphone, Pin, Plus, Trash2, Wallet } from "lucide-react";
import {
  acceptGuardianInvite, attemptScore, createGuardianLink, decideGuardianRequest, deleteNotice, gradeFor, noticeVisibleTo, postNotice, requestGuardianLink, setGuardianLinkStatus,
  setGuardianRequestYears, setGuardianShare, SHARE_ALL, SHARE_LABEL, studentCanRequestGuardian, togglePinNotice,
  type GuardianLink, type GuardianShare, type Notice, type NoticeAudience, serverAction,
} from "@/lib/store";
import { useSelectedYear } from "./session";
import { Empty, Modal, useContent } from "./base";
import { usePlacement } from "./people-tools";
import { useVisibleEvents } from "./extra-tools";
import { attendanceRateFor } from "./attendance-tools";
import { MyFees, useBalanceFor } from "./finance-tools";
import { StudentAttendance } from "./attendance-tools";
import { MyResults } from "./test-tools";
import { ChildReportCard } from "./report-tools";

const STATUS: Record<GuardianLink["status"], string> = { requested: "Waiting for approval", invited: "Invite not used yet", active: "Active", suspended: "Suspended", declined: "Declined", removed: "Removed" };
const pill = (s: GuardianLink["status"]) => s === "active" ? "approved" : s === "invited" || s === "requested" ? "" : "in-review";
const KEYS = Object.keys(SHARE_LABEL) as (keyof GuardianShare)[];

function ShareChecks({ value, onChange }: { value: GuardianShare; onChange: (v: GuardianShare) => void }) {
  return <div className="share-checks">{KEYS.map((k) => <label key={k} className="check-row"><input type="checkbox" checked={value[k]} onChange={(e) => onChange({ ...value, [k]: e.target.checked })} /> {SHARE_LABEL[k]}</label>)}</div>;
}

// ---------- the guardian's own view ----------

const CHILD_KEY = "aset-guardian-child";

/** The guardian's children (active or suspended links) and which one is selected. */
export function useChild() {
  const { guardianLinks, user } = useContent();
  const links = useMemo(() => guardianLinks.filter((l) => l.guardianId === user?.id && (l.status === "active" || l.status === "suspended")), [guardianLinks, user]);
  const [picked, setPicked] = useState("");
  useEffect(() => {
    try { setPicked(localStorage.getItem(CHILD_KEY) ?? ""); } catch { /* storage unavailable */ }
    const on = () => { try { setPicked(localStorage.getItem(CHILD_KEY) ?? ""); } catch { /* */ } };
    window.addEventListener("aset-child-change", on); return () => window.removeEventListener("aset-child-change", on);
  }, []);
  const link = links.find((l) => l.studentId === picked) ?? links[0];
  const pick = (id: string) => { try { localStorage.setItem(CHILD_KEY, id); } catch { /* */ } setPicked(id); window.dispatchEvent(new Event("aset-child-change")); };
  return { links, link, pick };
}

export function ChildSwitcher() {
  const { links, link, pick } = useChild();
  if (links.length < 2) return link ? <span className="child-name"><HeartHandshake /> {link.studentName}</span> : null;
  return <label className="child-switch"><HeartHandshake /><select className="select" aria-label="Child" value={link?.studentId} onChange={(e) => pick(e.target.value)}>{links.map((l) => <option key={l.studentId} value={l.studentId}>{l.studentName}</option>)}</select></label>;
}

/** Renders the section for the selected child only if the school shares it. */
export function ForChild({ need, children }: { need: keyof GuardianShare; children: (studentId: string) => ReactNode }) {
  const { link } = useChild();
  if (!link) return <Empty>No child is linked to your account yet. Ask the school for an invite code, then add it in Profile.</Empty>;
  if (link.status === "suspended") return <Empty><Lock className="inline-icon" /> Access to {link.studentName} is paused by the school. Message the admin if you think this is a mistake.</Empty>;
  if (!link.share[need]) return <Empty><Lock className="inline-icon" /> The school doesn’t share {SHARE_LABEL[need].toLowerCase()} with you for {link.studentName}.</Empty>;
  return <>{children(link.studentId)}</>;
}

export function ChildResults() { return <ForChild need="results">{(id) => <MyResults childId={id} />}</ForChild>; }
export function ChildReport() { return <ForChild need="results">{(id) => <ChildReportCard childId={id} />}</ForChild>; }
export function ChildAttendance() { return <ForChild need="attendance">{(id) => <StudentAttendance childId={id} />}</ForChild>; }
export function ChildFees() { return <ForChild need="fees">{(id) => <MyFees childId={id} />}</ForChild>; }

export function GuardianOverview() {
  const { link } = useChild();
  const { attendance, assessments, attempts } = useContent();
  const { placementOf } = usePlacement();
  const balance = useBalanceFor(link?.share.fees ? link.studentId : undefined);
  if (!link) return <ForChild need="results">{() => null}</ForChild>;
  const pl = placementOf(link.studentId);
  const res = attempts.filter((t) => t.studentId === link.studentId && t.submittedAt).map((t) => ({ t, a: assessments.find((x) => x.id === t.assessmentId)! })).filter((x) => x.a && x.a.kind !== "mock" && x.a.resultsPublished);
  const avg = res.length ? Math.round(res.reduce((n, x) => n + attemptScore(x.a, x.t).percent, 0) / res.length) : null;
  const att = attendanceRateFor(attendance, link.studentId);
  const on = link.status === "active";
  const tile = (show: boolean, icon: ReactNode, label: string, value: ReactNode, href: string) => <a href={href} className="student-panel role-metric"><span className="panel-icon icon-lavender">{icon}</span><div><p>{label}</p><strong>{on && show ? value : <Lock className="inline-icon" />}</strong></div></a>;
  return <>
    <p className="muted-text child-line"><b>{link.studentName}</b> · {pl ? `${pl.yearGroup} · ${pl.className}` : "Not placed in a class yet"} · {link.relationship}</p>
    {!on && <p className="auth-status">Access is paused by the school.</p>}
    <div className="role-metrics-grid three">
      {tile(link.share.results, <BarChart3 />, "Average (published results)", avg === null ? "—" : `${avg}% · ${gradeFor(avg)}`, "/platform/guardian/results")}
      {tile(link.share.attendance, <CalendarCheck />, "Attendance", att === null ? "—" : `${att}%`, "/platform/guardian/attendance")}
      {tile(link.share.fees, <Wallet />, "Fee balance", balance, "/platform/guardian/fees")}
    </div>
  </>;
}

export function AddChild() {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return <form className="admin-form" onSubmit={async (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const form = e.currentTarget; const r = await serverAction<ReturnType<typeof acceptGuardianInvite>>("acceptGuardianInvite", String(new FormData(form).get("code"))); setMsg(r.ok ? { ok: true, text: `${r.value.studentName} added.` } : { ok: false, text: r.error }); if (r.ok) form.reset(); }}>
    <label>Invite code from the school<input name="code" placeholder="GDN-…" required /></label>
    <button type="submit" className="role-primary-action">Add child</button>
    {msg && <p className={`auth-status ${msg.ok ? "ok" : ""}`}>{msg.text}</p>}
  </form>;
}

export function MyChildren() {
  const { links } = useChild();
  if (!links.length) return <Empty>No children linked yet.</Empty>;
  return <ul className="plain-list">{links.map((l) => <li key={l.id}><b>{l.studentName}</b><span>{l.relationship} · sees {KEYS.filter((k) => l.share[k]).map((k) => SHARE_LABEL[k].toLowerCase()).join(", ") || "nothing yet"}</span><span className={`status-pill ${pill(l.status)}`}>{STATUS[l.status]}</span></li>)}</ul>;
}

// ---------- student ----------

export function StudentGuardians() {
  const { guardianLinks, user, institution } = useContent();
  const { myPlacement } = usePlacement();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  if (!user) return null;
  const mine = guardianLinks.filter((l) => l.studentId === user.id && l.status !== "removed").sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const canRequest = studentCanRequestGuardian(institution, myPlacement?.yearGroup);
  return <div className="years-tool">
    {mine.length ? <ul className="plain-list">{mine.map((l) => <li key={l.id}><b>{l.guardianName}</b><span>{l.relationship}{l.status === "active" ? ` · can see ${KEYS.filter((k) => l.share[k]).map((k) => SHARE_LABEL[k].toLowerCase()).join(", ")}` : ""}{l.note ? ` · ${l.note}` : ""}</span><span className={`status-pill ${pill(l.status)}`}>{STATUS[l.status]}</span></li>)}</ul>
      : <Empty>No parent or guardian is linked to your account.</Empty>}
    {canRequest ? <form className="admin-form" onSubmit={(e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const d = new FormData(e.currentTarget); const r = requestGuardianLink({ guardianName: String(d.get("gname")), guardianEmail: String(d.get("gemail")), relationship: String(d.get("rel")) }); setMsg(r.ok ? { ok: true, text: "Request sent. Your admin will approve it and decide what your guardian can see." } : { ok: false, text: r.error }); if (r.ok) e.currentTarget.reset(); }}>
      <div className="form-row"><label>Guardian’s name<input name="gname" required /></label><label>Relationship<input name="rel" placeholder="e.g. Mother, Uncle" /></label></div>
      <label>Guardian’s email<input name="gemail" type="email" required /></label>
      <button type="submit" className="role-primary-action">Ask for a guardian link</button>
      {msg && <p className={`auth-status ${msg.ok ? "ok" : ""}`}>{msg.text}</p>}
    </form> : <p className="form-note">Guardian access for your year is set up by your school admin.</p>}
  </div>;
}

// ---------- admin ----------

export function GuardianRequestCount() {
  const { guardianLinks } = useContent();
  return <>{guardianLinks.filter((l) => l.status === "requested").length}</>;
}

export function GuardianRequests() {
  const { guardianLinks } = useContent();
  const [share, setShare] = useState<Record<string, GuardianShare>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const list = guardianLinks.filter((l) => l.status === "requested");
  if (!list.length) return <Empty>No requests waiting.</Empty>;
  return <div className="years-tool">{list.map((l) => <div key={l.id} className="request-card">
    <p><b>{l.studentName}</b> asked to link <b>{l.guardianName}</b> ({l.relationship}) · {l.guardianEmail}</p>
    <p className="form-note">Choose what this guardian can see:</p>
    <ShareChecks value={share[l.id] ?? SHARE_ALL} onChange={(v) => setShare({ ...share, [l.id]: v })} />
    <span className="row-actions"><input className="note-input" placeholder="Note (optional)" value={notes[l.id] ?? ""} onChange={(e) => setNotes({ ...notes, [l.id]: e.target.value })} aria-label="Note" />
      <button type="button" className="approve-btn" onClick={() => decideGuardianRequest(l.id, true, share[l.id] ?? SHARE_ALL, notes[l.id])}><Check /> Approve</button>
      <button type="button" className="dev-secondary danger" onClick={() => decideGuardianRequest(l.id, false, SHARE_ALL, notes[l.id])}>Decline</button></span>
  </div>)}</div>;
}

export function NewGuardianLinkButton() {
  const [open, setOpen] = useState(false);
  const { assignments } = useContent();
  const { byId, placementOf } = usePlacement();
  const students = assignments.filter((a) => a.kind === "student").map((a) => byId(a.userId)).filter((u): u is NonNullable<typeof u> => !!u).sort((a, b) => a.name.localeCompare(b.name));
  const [share, setShare] = useState<GuardianShare>({ ...SHARE_ALL });
  const [result, setResult] = useState<GuardianLink | null>(null);
  const [error, setError] = useState("");
  const close = () => { setOpen(false); setResult(null); setError(""); setShare({ ...SHARE_ALL }); };
  return <>
    <button type="button" className="header-btn" onClick={() => setOpen(true)}><Plus /> Link a guardian</button>
    {open && <Modal title="Link a parent/guardian" onClose={close}>
      {result ? <div className="admin-form modal-form">
        {result.status === "active" ? <p className="auth-status ok">{result.guardianName} already has a guardian account, so {result.studentName} was added to it straight away.</p>
          : <><p className="auth-status ok">Link created. Give {result.guardianName} these details to sign up as “Parent/guardian”:</p>
            <InviteDetails link={result} /></>}
        <button type="button" className="role-primary-action" onClick={close}>Done</button>
      </div> : <form className="admin-form modal-form" onSubmit={(e: FormEvent<HTMLFormElement>) => {
        e.preventDefault(); const d = new FormData(e.currentTarget);
        const r = createGuardianLink({ studentId: String(d.get("student")), guardianName: String(d.get("gname")), guardianEmail: String(d.get("gemail")), relationship: String(d.get("rel")), share });
        if (r.ok) setResult(r.value); else setError(r.error);
      }}>
        <label>Student<select name="student" className="select" required>{students.map((u) => { const pl = placementOf(u.id); return <option key={u.id} value={u.id}>{u.name}{pl ? ` · ${pl.className}` : ""}</option>; })}</select></label>
        <div className="form-row"><label>Guardian’s name<input name="gname" required /></label><label>Relationship<input name="rel" placeholder="e.g. Father" /></label></div>
        <label>Guardian’s email<input name="gemail" type="email" required /></label>
        <p className="form-note">What can this guardian see?</p>
        <ShareChecks value={share} onChange={setShare} />
        <button type="submit" className="role-primary-action">Create link</button>
        {error && <p className="auth-status">{error}</p>}
      </form>}
    </Modal>}
  </>;
}

function InviteDetails({ link }: { link: GuardianLink }) {
  const { institution } = useContent();
  const text = `A-set guardian invite for ${link.studentName}\nInstitution code: ${institution?.code}\nInvite code: ${link.inviteCode}\nEmail: ${link.guardianEmail}\nSign up at /platform/create-account → Parent/guardian`;
  const [copied, setCopied] = useState(false);
  return <div className="invite-box"><pre>{text}</pre><button type="button" className="dev-secondary" onClick={() => { navigator.clipboard?.writeText(text).then(() => setCopied(true), () => {}); }}><Copy /> {copied ? "Copied" : "Copy"}</button></div>;
}

export function GuardianLinksTable() {
  const { guardianLinks } = useContent();
  const [editing, setEditing] = useState<GuardianLink | null>(null);
  const [share, setShare] = useState<GuardianShare>(SHARE_ALL);
  const [showCode, setShowCode] = useState<GuardianLink | null>(null);
  const list = guardianLinks.filter((l) => l.status !== "requested").sort((a, b) => a.studentName.localeCompare(b.studentName));
  if (!list.length) return <Empty>No guardian links yet.</Empty>;
  return <>
    <div className="role-table-wrap"><table className="role-table">
      <thead><tr><th>Student</th><th>Guardian</th><th>Can see</th><th>Added by</th><th>Status</th><th></th></tr></thead>
      <tbody>{list.map((l) => <tr key={l.id}><td><b>{l.studentName}</b></td><td>{l.guardianName}<small className="muted"> · {l.relationship} · {l.guardianEmail}</small></td>
        <td><small>{KEYS.filter((k) => l.share[k]).map((k) => SHARE_LABEL[k]).join(", ") || "Nothing"}</small></td>
        <td><small>{l.requestedBy === "student" ? `Student request · approved by ${l.decidedByName ?? "—"}` : l.requestedByName}</small></td>
        <td><span className={`status-pill ${pill(l.status)}`}>{STATUS[l.status]}</span></td>
        <td>{l.status !== "removed" && l.status !== "declined" && <span className="row-actions">
          {l.status === "invited" && <button type="button" className="dev-secondary" onClick={() => setShowCode(l)}>Invite code</button>}
          <button type="button" className="dev-secondary" onClick={() => { setEditing(l); setShare(l.share); }}>What they see</button>
          {l.status === "active" && <button type="button" className="dev-secondary" onClick={() => setGuardianLinkStatus(l.id, "suspend")}>Suspend</button>}
          {l.status === "suspended" && <button type="button" className="dev-secondary" onClick={() => setGuardianLinkStatus(l.id, "restore")}>Restore</button>}
          <button type="button" className="dev-secondary danger" onClick={() => { if (window.confirm(`Remove ${l.guardianName}’s access to ${l.studentName}? This can’t be undone — a new link would be needed.`)) setGuardianLinkStatus(l.id, "remove"); }}>Remove</button>
        </span>}</td></tr>)}</tbody>
    </table></div>
    {editing && <Modal title={`What ${editing.guardianName} can see`} onClose={() => setEditing(null)}><div className="admin-form modal-form"><p className="form-note">For {editing.studentName}.</p><ShareChecks value={share} onChange={setShare} /><button type="button" className="role-primary-action" onClick={() => { setGuardianShare(editing.id, share); setEditing(null); }}>Save</button></div></Modal>}
    {showCode && <Modal title="Invite details" onClose={() => setShowCode(null)}><div className="admin-form modal-form"><InviteDetails link={showCode} /></div></Modal>}
  </>;
}

export function GuardianRequestYearsSetting() {
  const { years, institution } = useContent();
  const allowed = institution?.guardianRequestYears ?? [];
  if (!years.length) return <Empty>Add year groups first.</Empty>;
  return <div className="years-tool">
    <p className="form-note">Tick the years whose students are old enough to ask for a guardian link themselves. You still approve every request. For all other years, only you can create links.</p>
    <div className="share-checks">{years.map((y) => <label key={y.id} className="check-row"><input type="checkbox" checked={allowed.includes(y.name)} onChange={(e) => setGuardianRequestYears(e.target.checked ? [...allowed, y.name] : allowed.filter((x) => x !== y.name))} /> {y.name}</label>)}</div>
  </div>;
}

// ---------- notice board ----------

const AUD: Record<NoticeAudience, string> = { everyone: "Everyone", staff: "Staff", students: "Students", guardians: "Parents/guardians", year: "One year group" };

export function useVisibleNotices() {
  const { notices, user, assignments, guardianLinks } = useContent();
  return user ? notices.filter((n) => noticeVisibleTo(n, user, assignments, guardianLinks)).sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.createdAt.localeCompare(a.createdAt)) : [];
}

export function NoticeBoard({ canPost = false }: { canPost?: boolean }) {
  const { user, role, years } = useContent();
  const list = useVisibleNotices();
  const { year } = useSelectedYear();
  const [open, setOpen] = useState(false);
  const [aud, setAud] = useState<NoticeAudience>(role === "admin" ? "everyone" : "year");
  const [filter, setFilter] = useState("");
  const [error, setError] = useState("");
  const isAdmin = role === "admin";
  const yearChoices = isAdmin ? years.map((y) => y.name) : user?.yearGroups ?? [];
  const shown = list.filter((n) => !filter || (n.title + n.body).toLowerCase().includes(filter.toLowerCase()));
  const card = (n: Notice) => <article key={n.id} className={`notice ${n.pinned ? "pinned" : ""}`}>
    <header><b>{n.pinned && <Pin className="inline-icon" />} {n.title}</b>
      {(isAdmin || n.createdBy === user?.id) && <span className="row-actions">{isAdmin && <button type="button" className="icon-btn" aria-label={n.pinned ? "Unpin" : "Pin"} onClick={() => togglePinNotice(n.id)}><Pin /></button>}<button type="button" className="icon-btn" aria-label={`Delete ${n.title}`} onClick={() => { if (window.confirm("Delete this notice?")) deleteNotice(n.id); }}><Trash2 /></button></span>}</header>
    <p>{n.body}</p>
    <small>{n.createdByName} · {new Date(n.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })} · {n.audience === "year" ? n.yearGroup : AUD[n.audience]}</small>
  </article>;
  return <div className="years-tool">
    <div className="q-add"><input className="note-input notice-filter" placeholder="Filter notices" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter notices" />{canPost && <button type="button" className="role-primary-action as-button" onClick={() => setOpen(true)}><Megaphone /> Post notice</button>}</div>
    {shown.length ? <div className="notice-list">{shown.map(card)}</div> : <Empty>{filter ? "No notices match." : "No notices yet."}</Empty>}
    {open && <Modal title="Post a notice" onClose={() => setOpen(false)}>
      <form className="admin-form modal-form" onSubmit={(e: FormEvent<HTMLFormElement>) => {
        e.preventDefault(); const d = new FormData(e.currentTarget);
        const r = postNotice({ title: String(d.get("title")), body: String(d.get("body")), audience: aud, yearGroup: String(d.get("year") ?? year ?? ""), pinned: d.get("pinned") === "on" });
        if (!r.ok) setError(r.error); else { setError(""); setOpen(false); }
      }}>
        <label>Title<input name="title" required /></label>
        <label>Notice<textarea name="body" className="q-prompt" rows={5} required /></label>
        {isAdmin && <div className="access-segment small methods" role="radiogroup" aria-label="Who sees it">{(Object.keys(AUD) as NoticeAudience[]).map((a) => <button type="button" key={a} role="radio" aria-checked={aud === a} className={aud === a ? "active" : ""} onClick={() => setAud(a)}>{AUD[a]}</button>)}</div>}
        {aud === "year" && <label>Year group<select name="year" className="select" defaultValue={isAdmin ? yearChoices[0] : year ?? yearChoices[0]}>{yearChoices.map((y) => <option key={y} value={y}>{y}</option>)}</select></label>}
        {aud === "year" && <p className="form-note">Seen by the year’s students, staff, and parents/guardians of those students.</p>}
        {isAdmin && <label className="check-row"><input type="checkbox" name="pinned" /> Pin to the top</label>}
        <button type="submit" className="role-primary-action">Post notice</button>
        {error && <p className="auth-status">{error}</p>}
      </form>
    </Modal>}
  </div>;
}

/** Small list of the latest notices with a link to the board. */
export function LatestNotices({ href, limit = 3 }: { href: string; limit?: number }) {
  const list = useVisibleNotices().slice(0, limit);
  if (!list.length) return <Empty>No notices.</Empty>;
  return <ul className="date-list">{list.map((n) => <li key={n.id}><span className="panel-icon icon-lavender">{n.pinned ? <Pin /> : <Megaphone />}</span><span><b>{n.title}</b><small>{n.body.slice(0, 80)}{n.body.length > 80 ? "…" : ""}</small></span><a className="panel-action" href={href}>Open</a></li>)}</ul>;
}

/** Events for the guardian: everyone + their children's years. */
export function GuardianUpcoming() {
  const events = useVisibleEvents().filter((e) => e.date >= new Date().toISOString().slice(0, 10)).slice(0, 5);
  if (!events.length) return <Empty>No upcoming events.</Empty>;
  return <ul className="date-list">{events.map((e) => { const d = new Date(e.date + "T00:00:00"); return <li key={e.id}><span className="date-chip"><small>{d.toLocaleDateString(undefined, { weekday: "short" })}</small><b>{d.toLocaleDateString(undefined, { day: "numeric", month: "short" })}</b></span><span><b>{e.title}</b><small>{[e.start, e.location].filter(Boolean).join(" · ") || "All day"}</small></span></li>; })}</ul>;
}
