"use client";
// Working front-end features. They read and write the temporary sample store (lib/demo-store.ts)
// and will be pointed at the real backend later without changing how the pages look.
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Bell, CalendarDays, Check, ClipboardList, FileText, KeyRound, Pencil, Plus, Send, Trash2, X } from "lucide-react";
import {
  addClass, addSubject, addYear, approveExam, canCreate, changePassword, createAssessment, deleteAssessment, institutionUsers,
  postMessage, deleteSpaceMessage, setCurrency, setSessionEnd, defaultSessionEnd, removeClass, removeSubject, removeUser, removeYear, renameInstitution, resetPassword, ROLE_LABEL, updateProfile,
  isForStudent, totalMarks,
  type Assessment, type AssessmentKind, type Assignment, type Role, type User,
} from "@/lib/demo-store";
import { assessmentHref } from "./test-tools";
import { useSelectedYear, useSession } from "./session";
import { Empty, Modal, useContent } from "./base";
import { ClassManagerButton, ClassSummary, StudentClassSelect } from "./people-tools";
export { Modal, useContent } from "./base";

// ---------- shared helpers ----------


const KIND_LABEL: Record<AssessmentKind, string> = { mock: "Mock test", "school-test": "School test", exam: "Exam" };
const STATUS_LABEL: Record<Assessment["status"], string> = { published: "Published", filed: "Filed", "in-review": "Awaiting review", approved: "Confirmed" };
const same = (a?: string, b?: string) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();
const fmtDate = (d: string) => { const x = new Date(d + "T00:00:00"); return isNaN(+x) ? d : x.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" }); };
const today = () => new Date().toISOString().slice(0, 10);
const isTeacher = (u: User) => u.roles.some((r) => r === "class-teacher" || r === "subject-teacher");



// ---------- create tests, mocks and exams ----------

function AssessmentForm({ kind, onDone }: { kind: AssessmentKind; onDone: () => void }) {
  const { years, subjects, user } = useContent();
  const [year, setYear] = useState("");
  const [graded, setGraded] = useState(true);
  const [error, setError] = useState("");
  const classes = years.find((y) => same(y.name, year))?.classes ?? [];

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!e.currentTarget.reportValidity()) return;
    const d = new FormData(e.currentTarget);
    const r = createAssessment({ kind, title: String(d.get("title")), subject: String(d.get("subject")), yearGroup: String(d.get("year")), className: String(d.get("class") ?? ""), date: String(d.get("date")), durationMins: Number(d.get("duration")), graded });
    if (!r.ok) return setError(r.error);
    onDone();
    window.location.href = assessmentHref(r.value.id, "questions");
  }

  return <form className="admin-form modal-form" onSubmit={submit}>
    {kind === "school-test" && <div className="access-segment small" role="radiogroup" aria-label="Grading">
      <button type="button" role="radio" aria-checked={graded} className={graded ? "active" : ""} onClick={() => setGraded(true)}>Graded</button>
      <button type="button" role="radio" aria-checked={!graded} className={!graded ? "active" : ""} onClick={() => setGraded(false)}>Non-graded</button>
    </div>}
    {kind === "school-test" && <p className="form-note">{graded ? "Graded tests count towards students’ school grades." : "Non-graded tests help you see strengths and what to teach next."}</p>}
    <label>Title<input name="title" placeholder={kind === "exam" ? "e.g. English Paper 1" : kind === "mock" ? "e.g. Algebra practice" : "e.g. Mid-term test: Algebra"} required /></label>
    <div className="form-row">
      <label>Subject<input name="subject" list="aset-subjects" placeholder="Subject" required /></label>
      <label>Year / level<input name="year" list="aset-years" placeholder="e.g. Year 10" value={year} onChange={(e) => setYear(e.target.value)} required /></label>
    </div>
    <div className="form-row">
      <label>Class (optional)<input name="class" list="aset-classes" placeholder={kind === "exam" ? "All classes" : "e.g. 10A"} /></label>
      <label>Date<input name="date" type="date" defaultValue={today()} required /></label>
    </div>
    <label>Duration (minutes)<input name="duration" type="number" min={5} max={480} defaultValue={kind === "exam" ? 120 : 40} required /></label>
    <datalist id="aset-subjects">{subjects.map((s) => <option key={s.id} value={s.name} />)}</datalist>
    <datalist id="aset-years">{years.map((y) => <option key={y.id} value={y.name} />)}</datalist>
    <datalist id="aset-classes">{classes.map((c) => <option key={c} value={c} />)}</datalist>
    <p className="form-note">
      {kind === "mock" && "Mock tests are for practice and don’t count towards grades. They publish straight away."}
      {kind === "school-test" && "You approve your own school test. It’s filed with the exam board, your year admin and the school admin."}
      {kind === "exam" && "New exams go to the exam board approval queue. Once approved they appear on the exam calendar."}
    </p>
    {!user && <p className="auth-status">Sign in (or use “Open as” on the /dev page) to save.</p>}
    <button type="submit" className="role-primary-action">{kind === "exam" ? "Create exam and add questions" : kind === "school-test" ? "Create school test and add questions" : "Create mock and add questions"}</button>
    {error && <p className="auth-status">{error}</p>}
  </form>;
}

/** Button + modal. Hidden for signed-in roles that can't create this kind (e.g. a class teacher can't create school tests). */
export function CreateAssessmentButton({ kind, label, variant = "primary" }: { kind: AssessmentKind; label?: string; variant?: "primary" | "link" | "wide" }) {
  const { user, role } = useSession();
  const [open, setOpen] = useState(false);
  if (user && !canCreate(role, kind)) return null;
  const text = label ?? (kind === "exam" ? "Create exam" : kind === "school-test" ? "Create school test" : "Create mock test");
  return <>
    <button type="button" className={variant === "link" ? "panel-action as-button" : variant === "wide" ? "role-primary-action wide" : "role-primary-action as-button"} onClick={() => setOpen(true)}><Plus /> {text}</button>
    {open && <Modal title={text} onClose={() => setOpen(false)}><AssessmentForm kind={kind} onDone={() => setOpen(false)} /></Modal>}
  </>;
}

// ---------- lists of tests and exams ----------

export type AssessmentView = "mine" | "school-tests" | "exam-queue" | "exam-calendar" | "year" | "all" | "student" | "class" | "results";

function pick(view: AssessmentView, list: Assessment[], userId: string | undefined, year: string | null, assignments: Assignment[] = []) {
  const live = (a: Assessment) => a.kind === "school-test" || (a.kind === "exam" && a.status === "approved");
  const myClass = assignments.find((x) => x.kind === "class-teacher" && x.userId === userId);
  const forMyClass = (a: Assessment) => !!myClass && same(a.yearGroup, myClass.yearGroup) && (!a.className || same(a.className, myClass.className));
  switch (view) {
    case "mine": return list.filter((a) => a.createdBy === userId);
    case "school-tests": return list.filter((a) => a.kind === "school-test");
    case "exam-queue": return list.filter((a) => a.kind === "exam" && a.status === "in-review");
    case "exam-calendar": return list.filter((a) => a.kind === "exam" && a.status === "approved");
    case "year": return list.filter((a) => a.kind !== "mock" && same(a.yearGroup, year ?? ""));
    case "all": return list.filter((a) => a.kind !== "mock");
    case "student": return list.filter((a) => !!userId && isForStudent(a, userId, assignments));
    case "class": return list.filter((a) => (a.kind === "mock" && a.createdBy === userId) || (live(a) && forMyClass(a)));
    case "results": return list.filter((a) => a.kind !== "mock" && a.graded && (a.kind === "school-test" || a.status === "approved"));
  }
}

export function useAssessments(view: AssessmentView) {
  const { assessments, user, assignments } = useContent();
  const { year } = useSelectedYear();
  return pick(view, assessments, user?.id, year, assignments).sort((a, b) => a.date.localeCompare(b.date));
}

const COLUMNS: Record<AssessmentView, string[]> = {
  mine: ["Title", "Type", "Subject", "Year / class", "Date", "Questions", "Status", ""],
  "school-tests": ["Test", "Subject", "Year / class", "Graded", "Teacher", "Date"],
  "exam-queue": ["Exam paper", "Subject", "Year group", "Submitted by", "Date", "Questions", "Status", ""],
  "exam-calendar": ["Exam", "Subject", "Date", "Year group(s)", "Schedule status", ""],
  year: ["Title", "Type", "Subject", "Class", "Set by", "Date", "Status"],
  all: ["Title", "Type", "Subject", "Year / class", "Set by", "Date", "Status"],
  student: ["Title", "Type", "Subject", "Date", "Duration", ""],
  class: ["Title", "Type", "Subject", "Year / class", "Date"],
  results: ["Assessment", "Type", "Subject", "Year / class", "Date", "Results"],
};

export function AssessmentTable({ view, empty }: { view: AssessmentView; empty: string }) {
  const rows = useAssessments(view);
  const { role } = useSession();
  const { attempts, user } = useContent();
  const qs = (a: Assessment) => a.questions.length ? `${a.questions.length} (${totalMarks(a)} marks)` : <span className="status-pill in-review">None yet</span>;
  const manage = (a: Assessment) => <span className="row-actions"><a className="dev-secondary" href={assessmentHref(a.id, "questions")}><Pencil /> Questions</a><a className="dev-secondary" href={assessmentHref(a.id, "marking")}>Marking</a></span>;
  const studentAction = (a: Assessment) => {
    const t = attempts.find((x) => x.assessmentId === a.id && x.studentId === user?.id);
    if (t?.submittedAt) return <a className="dev-secondary" href={assessmentHref(a.id, "result")}>{a.resultsPublished ? "View result" : "Submitted"}</a>;
    if (t) return <a className="role-primary-action as-button" href={assessmentHref(a.id, "take")}>Continue</a>;
    if (a.date > today() || !a.questions.length) return <span className="status-pill">{a.date > today() ? "Opens " + fmtDate(a.date) : "Not ready"}</span>;
    return <a className="role-primary-action as-button" href={assessmentHref(a.id, "take")}>Start</a>;
  };
  if (!rows.length) return <div className="role-table-wrap"><table className="role-table"><thead><tr>{COLUMNS[view].map((c, i) => <th key={i}>{c}</th>)}</tr></thead><tbody><tr><td colSpan={COLUMNS[view].length} className="empty-cell"><Empty>{empty}</Empty></td></tr></tbody></table></div>;
  const where = (a: Assessment) => [a.yearGroup, a.className].filter(Boolean).join(" · ");
  const status = (a: Assessment) => <span className={`status-pill ${a.status}`}>{STATUS_LABEL[a.status]}</span>;
  const type = (a: Assessment) => <span className={`type-pill ${a.kind}`}>{KIND_LABEL[a.kind]}{a.kind === "school-test" ? (a.graded ? " · graded" : " · non-graded") : ""}</span>;
  return <div className="role-table-wrap"><table className="role-table">
    <thead><tr>{COLUMNS[view].map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
    <tbody>{rows.map((a) => <tr key={a.id}>{(() => {
      switch (view) {
        case "mine": return <><td><b>{a.title}</b></td><td>{type(a)}</td><td>{a.subject}</td><td>{where(a)}</td><td>{fmtDate(a.date)}</td><td>{qs(a)}</td><td>{status(a)}</td><td><span className="row-actions">{role === "student" ? studentAction(a) : manage(a)}{role === "student" && <a className="dev-secondary" href={assessmentHref(a.id, "questions")}><Pencil /> Questions</a>}<button type="button" className="icon-btn" aria-label={`Delete ${a.title}`} onClick={() => deleteAssessment(a.id)}><Trash2 /></button></span></td></>;
        case "school-tests": return <><td><b>{a.title}</b></td><td>{a.subject}</td><td>{where(a)}</td><td>{a.graded ? "Graded" : "Non-graded"}</td><td>{a.createdByName}</td><td>{fmtDate(a.date)}</td></>;
        case "exam-queue": return <><td><b>{a.title}</b></td><td>{a.subject}</td><td>{a.yearGroup}</td><td>{a.createdByName}</td><td>{fmtDate(a.date)}</td><td>{qs(a)}</td><td>{status(a)}</td><td>{role === "exam-board" && <span className="row-actions"><a className="dev-secondary" href={assessmentHref(a.id, "questions")}><Pencil /> Questions</a><button type="button" className="approve-btn" onClick={() => approveExam(a.id)}><Check /> Approve</button></span>}</td></>;
        case "exam-calendar": return <><td><b>{a.title}</b></td><td>{a.subject}</td><td>{fmtDate(a.date)}</td><td>{a.yearGroup}</td><td>{status(a)}</td><td>{role === "exam-board" && manage(a)}</td></>;
        case "year": return <><td><b>{a.title}</b></td><td>{type(a)}</td><td>{a.subject}</td><td>{a.className ?? "All"}</td><td>{a.createdByName}</td><td>{fmtDate(a.date)}</td><td>{status(a)}</td></>;
        case "all": return <><td><b>{a.title}</b></td><td>{type(a)}</td><td>{a.subject}</td><td>{where(a)}</td><td>{a.createdByName}</td><td>{fmtDate(a.date)}</td><td>{status(a)}</td></>;
        case "student": return <><td><b>{a.title}</b></td><td>{type(a)}</td><td>{a.subject}</td><td>{fmtDate(a.date)}</td><td>{a.durationMins} min</td><td><span className="row-actions">{studentAction(a)}{a.createdBy === user?.id && <a className="dev-secondary" href={assessmentHref(a.id, "questions")}><Pencil /> Questions</a>}</span></td></>;
        case "class": return <><td><b>{a.title}</b></td><td>{type(a)}</td><td>{a.subject}</td><td>{where(a)}</td><td>{fmtDate(a.date)}</td></>;
        case "results": return <><td><b>{a.title}</b></td><td>{type(a)}</td><td>{a.subject}</td><td>{where(a)}</td><td>{fmtDate(a.date)}</td><td><span className="status-pill">Not marked yet</span></td></>;
      }
    })()}</tr>)}</tbody>
  </table></div>;
}

/** Live numbers for stat cards. */
export type CountKey = AssessmentView | "years" | "classes" | "subjects" | "students" | "teachers" | "staff";
export function Count({ of }: { of: CountKey }) {
  const { assessments, years, subjects, user, institution, assignments } = useContent();
  const { year } = useSelectedYear();
  if (!institution) return <>—</>;
  const people = institutionUsers(institution.id);
  const n = (() => {
    switch (of) {
      case "years": return years.length;
      case "classes": return years.reduce((t, y) => t + y.classes.length, 0);
      case "subjects": return subjects.length;
      case "students": return people.filter((u) => u.roles.includes("student")).length;
      case "teachers": return people.filter(isTeacher).length;
      case "staff": return people.filter((u) => !u.roles.includes("student")).length;
      default: return pick(of, assessments, user?.id, year, assignments).length;
    }
  })();
  return <>{n}</>;
}

/** Upcoming tests and exams as a dated list (calendar panels). */
export function UpcomingList({ view, empty, limit = 5 }: { view: AssessmentView; empty: string; limit?: number }) {
  const rows = useAssessments(view).filter((a) => a.date >= today()).slice(0, limit);
  if (!rows.length) return <Empty>{empty}</Empty>;
  return <ul className="date-list">{rows.map((a) => {
    const d = new Date(a.date + "T00:00:00");
    return <li key={a.id}>
      <span className="date-chip"><small>{d.toLocaleDateString(undefined, { weekday: "short" })}</small><b>{d.toLocaleDateString(undefined, { day: "numeric", month: "short" })}</b></span>
      <span><b>{a.title}</b><small>{a.subject} · {[a.yearGroup, a.className].filter(Boolean).join(" · ")}</small></span>
      <em className={`type-pill ${a.kind}`}>{KIND_LABEL[a.kind]}</em>
    </li>;
  })}</ul>;
}

/** Recent tests and exams created across the institution (activity panels). */
export function ActivityFeed({ view = "all", empty = "No activity yet." }: { view?: AssessmentView; empty?: string }) {
  const rows = [...useAssessments(view)].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
  if (!rows.length) return <Empty>{empty}</Empty>;
  return <ul className="activity-list">{rows.map((a) => <li key={a.id}>
    <span className="panel-icon icon-lavender">{a.kind === "exam" ? <FileText /> : <ClipboardList />}</span>
    <span><b>{a.kind === "exam" ? (a.status === "approved" ? `Exam confirmed: ${a.title}` : `Exam submitted for review: ${a.title}`) : a.kind === "school-test" ? `School test filed: ${a.title}` : `Mock test created: ${a.title}`}</b>
      <small>{a.createdByName} · {a.subject} · {a.yearGroup}{a.kind === "school-test" ? (a.graded ? " · graded" : " · non-graded") : ""}</small></span>
    <time>{new Date(a.createdAt).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</time>
  </li>)}</ul>;
}

// ---------- notifications ----------

export function NotificationBell() {
  const { role } = useSession();
  const view: AssessmentView = role === "student" ? "student" : role === "exam-board" ? "all" : role === "year-admin" ? "year" : "all";
  const rows = [...useAssessments(view)].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);
  const { dms, user: me } = useContent();
  const unread = me ? dms.filter((m) => m.toId === me.id && !m.readAt).length : 0;
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    window.addEventListener("mousedown", close);
    return () => window.removeEventListener("mousedown", close);
  }, [open]);
  return <div className="user-menu" ref={ref}>
    <button type="button" className="bell-button" aria-label="Notifications" aria-expanded={open} onClick={() => setOpen(!open)}><Bell />{(rows.length > 0 || unread > 0) && <i className="bell-dot" />}</button>
    {open && <div className="user-menu-pop notif-pop">
      <p><b>Notifications</b></p>
      {unread > 0 && role && <a className="notif-row unread" href={`/platform/${role}/messages`}><Send /><span><b>{unread} unread {unread === 1 ? "message" : "messages"}</b><small>Open your messages</small></span></a>}
      {rows.length ? rows.map((a) => <div key={a.id} className="notif-row"><CalendarDays /><span><b>{a.title}</b><small>{KIND_LABEL[a.kind]} · {fmtDate(a.date)} · {STATUS_LABEL[a.status]}</small></span></div>)
        : <p><small>You’re all caught up.</small></p>}
    </div>}
  </div>;
}

// ---------- spaces (group messages) ----------

export function SpaceChat({ space, placeholder = "Write a message", empty = "No messages yet. Start the conversation.", readOnly = false, canModerate = false, badgeFor }: { space: string; placeholder?: string; empty?: string; readOnly?: boolean; canModerate?: boolean; badgeFor?: (userId: string) => string | undefined }) {
  const { messages, user } = useContent();
  const [text, setText] = useState("");
  const list = messages.filter((m) => m.space === space).slice(-30);
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "nearest" }); }, [list.length]);
  return <div className="space-chat">
    <div className="space-messages">
      {list.length ? list.map((m) => <div key={m.id} className={`space-msg ${m.userId === user?.id ? "me" : ""}`}><small>{m.userName}{badgeFor?.(m.userId) ? <em className="msg-badge">{badgeFor(m.userId)}</em> : null} · {new Date(m.createdAt).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}{canModerate && <button type="button" className="msg-remove" onClick={() => deleteSpaceMessage(m.id)} aria-label="Remove message">Remove</button>}</small><p>{m.text}</p></div>)
        : <Empty>{empty}</Empty>}
      <div ref={endRef} />
    </div>
    {readOnly ? <p className="form-note">View only — you’re monitoring this space.</p> : <form className="role-space-composer" onSubmit={(e) => { e.preventDefault(); if (postMessage(space, text)) setText(""); }}>
      <input aria-label="Message" placeholder={user ? placeholder : "Sign in to send messages"} value={text} onChange={(e) => setText(e.target.value)} disabled={!user} />
      <button type="submit" aria-label="Send message" disabled={!user || !text.trim()}><Send /></button>
    </form>}
  </div>;
}

// ---------- years, classes and subjects (general admin) ----------

export function YearsClassesTool({ editable = true }: { editable?: boolean }) {
  const { years, user } = useContent();
  const isAdmin = !!user?.roles.includes("admin") && editable;
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  return <div className="years-tool">
    {isAdmin && <form className="inline-form" onSubmit={(e) => { e.preventDefault(); const r = addYear(name); if (!r.ok) setError(r.error); else { setName(""); setError(""); } }}>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New year or level, e.g. Year 7, JSS 1, 100 Level" aria-label="Year name" />
      <button type="submit" className="role-primary-action as-button"><Plus /> Add year</button>
    </form>}
    {error && <p className="auth-status">{error}</p>}
    {years.length ? <div className="year-cards">{years.map((y) => <YearCard key={y.id} id={y.id} name={y.name} classes={y.classes} editable={isAdmin} />)}</div>
      : <Empty>{isAdmin ? "No years yet. Add your first year or level above." : "No years have been set up yet."}</Empty>}
  </div>;
}

function YearCard({ id, name, classes, editable }: { id: string; name: string; classes: string[]; editable: boolean }) {
  const [value, setValue] = useState("");
  return <div className="year-card">
    <div className="year-card-head"><b>{name}</b><small>{classes.length} {classes.length === 1 ? "class" : "classes"}</small>{editable && <button type="button" className="icon-btn" aria-label={`Delete ${name}`} onClick={() => removeYear(id)}><Trash2 /></button>}</div>
    <ul className="class-rows">
      {classes.map((c) => <li key={c}>
        <span><b>{c}</b><ClassSummary year={name} cls={c} /></span>
        {editable && <><ClassManagerButton year={name} cls={c} /><button type="button" className="icon-btn" aria-label={`Remove ${c}`} onClick={() => removeClass(id, c)}><X /></button></>}
      </li>)}
      {!classes.length && <li><small className="muted">No classes yet</small></li>}
    </ul>
    {editable && <form onSubmit={(e) => { e.preventDefault(); addClass(id, value); setValue(""); }} className="inline-form small">
      <input value={value} onChange={(e) => setValue(e.target.value)} placeholder="Add class, e.g. 10A" aria-label={`Add class to ${name}`} />
      <button type="submit" className="dev-secondary"><Plus /> Add</button>
    </form>}
  </div>;
}

export function SubjectsTool({ editable = true }: { editable?: boolean }) {
  const { subjects, user } = useContent();
  const isAdmin = !!user?.roles.includes("admin") && editable;
  const [name, setName] = useState("");
  return <div className="years-tool">
    {isAdmin && <form className="inline-form" onSubmit={(e) => { e.preventDefault(); addSubject(name); setName(""); }}>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New subject, e.g. Physics" aria-label="Subject name" />
      <button type="submit" className="role-primary-action as-button"><Plus /> Add subject</button>
    </form>}
    {subjects.length ? <div className="year-chips big">{subjects.map((s) => <span key={s.id} className="year-chip">{s.name}{isAdmin && <button type="button" aria-label={`Remove ${s.name}`} onClick={() => removeSubject(s.id)}><X /></button>}</span>)}</div>
      : <Empty>{isAdmin ? "No subjects yet. Add the subjects your institution teaches." : "No subjects have been set up yet."}</Empty>}
  </div>;
}

// ---------- people ----------

export function PeopleList({ filter, empty, manage = false }: { filter: "students" | "teachers" | "staff" | "everyone"; empty: string; manage?: boolean }) {
  const { institution, user } = useSession();
  const [reset, setReset] = useState<{ name: string; password: string } | null>(null);
  if (!institution) return <Empty>{empty}</Empty>;
  const people = institutionUsers(institution.id).filter((u) =>
    filter === "students" ? u.roles.includes("student")
      : filter === "teachers" ? isTeacher(u)
        : filter === "staff" ? !u.roles.includes("student")
          : true);
  const canManage = manage && !!user?.roles.includes("admin");
  if (!people.length) return <Empty>{empty}</Empty>;
  return <>
    <div className="role-table-wrap"><table className="role-table">
      <thead><tr><th>Name</th><th>Role</th><th>Email</th>{filter === "students" && <th>Class</th>}<th>Joined</th>{canManage && <th></th>}</tr></thead>
      <tbody>{people.map((u) => <tr key={u.id}>
        <td><b>{u.name}</b></td><td>{u.roles.map((r) => ROLE_LABEL[r]).join(" + ")}{u.yearGroups?.length ? ` · ${u.yearGroups.join(", ")}` : ""}</td><td>{u.email}</td>
        {filter === "students" && <td>{canManage ? <StudentClassSelect userId={u.id} /> : <PlacementText userId={u.id} />}</td>}
        <td>{new Date(u.createdAt).toLocaleDateString()}</td>
        {canManage && <td className="row-actions">{u.id !== user!.id && <>
          <button type="button" className="icon-btn" title="Reset password" aria-label={`Reset password for ${u.name}`} onClick={() => { const p = resetPassword(u.id); if (p) setReset({ name: u.name, password: p }); }}><KeyRound /></button>
          <button type="button" className="icon-btn" title="Remove account" aria-label={`Remove ${u.name}`} onClick={() => removeUser(u.id)}><Trash2 /></button>
        </>}</td>}
      </tr>)}</tbody>
    </table></div>
    {reset && <div className="credential-box" role="status"><b>New temporary password for {reset.name}:</b><code>{reset.password}</code><small>Share it with them. It is only shown once.</small><button type="button" className="dev-secondary" onClick={() => setReset(null)}>Done</button></div>}
  </>;
}

function PlacementText({ userId }: { userId: string }) {
  const { assignments } = useContent();
  const p = assignments.find((a) => a.kind === "student" && a.userId === userId);
  return <>{p ? `${p.yearGroup} · ${p.className}` : "—"}</>;
}

// ---------- settings & profile ----------

export function InstitutionSettings() {
  const { institution, user } = useSession();
  const [saved, setSaved] = useState(false);
  if (!institution || !user?.roles.includes("admin")) return <Empty>Sign in as a general admin to change institution settings.</Empty>;
  return <form className="admin-form" onSubmit={(e) => { e.preventDefault(); const d = new FormData(e.currentTarget); setCurrency(String(d.get("currency"))); setSessionEnd(String(d.get("sessionEnd"))); setSaved(renameInstitution(String(d.get("name")))); }}>
    <label>Institution name<input name="name" defaultValue={institution.name} required /></label>
    <label>Currency symbol (used in Finance)<input name="currency" defaultValue={institution.currency ?? "₦"} maxLength={4} placeholder="₦" /></label>
    <label>Session ends on (used for “Full session” groups)<input name="sessionEnd" type="date" defaultValue={institution.sessionEnd ?? defaultSessionEnd()} /></label>
    <label>Institution code<input value={institution.code} readOnly /></label>
    <button type="submit" className="role-primary-action">Save changes</button>
    {saved && <p className="auth-status ok">Saved.</p>}
  </form>;
}

export function ProfileSettings() {
  const { user, role } = useSession();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  if (!user) return <Empty>Sign in to see your profile.</Empty>;
  return <div className="profile-grid">
    <form className="admin-form" onSubmit={(e) => { e.preventDefault(); const ok = updateProfile({ name: String(new FormData(e.currentTarget).get("name")) }); setMsg({ ok, text: ok ? "Profile saved." : "Enter your name." }); }}>
      <h3 className="list-title">Your details</h3>
      <label>Full name<input name="name" defaultValue={user.name} required /></label>
      <label>Email<input value={user.email} readOnly /></label>
      <label>Role<input value={(user.roles.map((r) => ROLE_LABEL[r]).join(" + ")) + (role ? ` (now: ${ROLE_LABEL[role]})` : "")} readOnly /></label>
      <button type="submit" className="role-primary-action">Save profile</button>
    </form>
    <form className="admin-form" onSubmit={(e) => { e.preventDefault(); const d = new FormData(e.currentTarget); const r = changePassword(String(d.get("current")), String(d.get("next"))); setMsg(r.ok ? { ok: true, text: "Password changed." } : { ok: false, text: r.error }); if (r.ok) e.currentTarget.reset(); }}>
      <h3 className="list-title">Change password</h3>
      <label>Current password<input name="current" type="password" required /></label>
      <label>New password<input name="next" type="password" minLength={8} required /></label>
      <button type="submit" className="role-primary-action">Change password</button>
    </form>
    {msg && <p className={`auth-status ${msg.ok ? "ok" : ""}`}>{msg.text}</p>}
  </div>;
}

/** Shows the institution's years as attendance rows until attendance is recorded. */
export function YearRows({ empty }: { empty: string }) {
  const { years } = useContent();
  if (!years.length) return <Empty>{empty}</Empty>;
  return <ul className="attention-list">{years.map((y) => <li key={y.id}><span className="panel-icon icon-lavender"><CalendarDays /></span><span><b>{y.name}</b><small>{y.classes.length} {y.classes.length === 1 ? "class" : "classes"}</small></span><em>—</em></li>)}</ul>;
}

