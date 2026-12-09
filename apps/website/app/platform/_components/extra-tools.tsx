"use client";
// Search, events calendar, record requests, notifications, exam-board tiles.
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Bell, CalendarDays, Megaphone, Check, ChevronRight, ClipboardList, FileText, FolderOpen, Layers3, MapPin, MessageSquare, Plus, Search, Trash2, UserRound, X } from "lucide-react";
import {
  attemptScore, canMessage, noticeVisibleTo, createEvent, createRecordRequest, decideRecordRequest, deleteEvent, eventVisibleTo, groupIsActive, institutionUsers, isForStudent, markNotificationsSeen, ROLE_LABEL,
  type EventAudience, type RecordRequestKind, type SchoolEvent,
} from "@/lib/demo-store";
import { useSelectedYear, useSession } from "./session";
import { Empty, Modal, useContent } from "./base";
import { usePlacement } from "./people-tools";
import { assessmentHref } from "./test-tools";
import { groupHref } from "./group-tools";

const same = (a?: string, b?: string) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();
const today = () => new Date().toISOString().slice(0, 10);
const nice = (d: string) => new Date(d + "T00:00:00").toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });

// ---------- search ----------

type Hit = { kind: string; title: string; sub: string; href?: string };
const KIND_ICON: Record<string, typeof Search> = { Notice: Megaphone, Page: Layers3, Person: UserRound, Test: ClipboardList, Classwork: FileText, Resource: FolderOpen, Group: Layers3, Event: CalendarDays };

/** Searches only what the signed-in role is allowed to see. */
export function SearchBox({ pages = [], placeholder = "Search" }: { pages?: { label: string; href: string }[]; placeholder?: string }) {
  const c = useContent();
  const { studentsIn, myClass, myTeaching, myPlacement } = usePlacement();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    window.addEventListener("mousedown", close); return () => window.removeEventListener("mousedown", close);
  }, []);

  const hits = useMemo<Hit[]>(() => {
    const term = q.trim().toLowerCase();
    if (term.length < 2 || !c.user || !c.role) return [];
    const me = c.user, role = c.role, base = `/platform/${role}`;
    const match = (...xs: (string | undefined)[]) => xs.some((x) => x?.toLowerCase().includes(term));
    const out: Hit[] = [];
    for (const p of pages) if (match(p.label)) out.push({ kind: "Page", title: p.label, sub: "Go to page", href: p.href });
    // People this role may see
    const people = c.institution ? institutionUsers(c.institution.id) : [];
    const { year } = { year: me.yearGroups?.[0] };
    const visible = people.filter((u) => u.id !== me.id && (
      role === "admin" ? true
        : role === "guardian" ? canMessage(me, u, c.assignments)
        : role === "student" ? canMessage(me, u, c.assignments) || (!!myPlacement && studentsIn(myPlacement.yearGroup, myPlacement.className).some((x) => x.u.id === u.id))
          : role === "year-admin" ? (!u.roles.includes("student") || studentsIn(year ?? "").some((x) => x.u.id === u.id))
            : role === "exam-board" ? true
              : !u.roles.includes("student") || [...myTeaching, ...(myClass ? [myClass] : [])].some((a) => studentsIn(a.yearGroup, a.className).some((x) => x.u.id === u.id))));
    for (const u of visible) if (match(u.name, u.email)) out.push({ kind: "Person", title: u.name, sub: u.roles.map((r) => ROLE_LABEL[r]).join(" + "), href: role === "admin" ? `${base}/${u.roles.includes("student") ? "students" : "staff"}` : canMessage(me, u, c.assignments) ? `${base}/messages` : undefined });
    // Tests & exams
    for (const a of c.assessments) {
      const mine = a.createdBy === me.id || (a.kind === "exam" && role === "exam-board");
      const allowed = role === "student" ? isForStudent(a, me.id, c.assignments) : mine || (a.kind !== "mock" && (role === "admin" || role === "exam-board" || (role === "year-admin" && (me.yearGroups ?? []).some((y) => same(y, a.yearGroup)))));
      if (allowed && match(a.title, a.subject)) out.push({ kind: "Test", title: a.title, sub: `${a.subject} · ${a.yearGroup} · ${a.date}`, href: role === "student" ? assessmentHref(a.id, c.attempts.some((t) => t.assessmentId === a.id && t.studentId === me.id && t.submittedAt) ? "result" : "take") : mine ? assessmentHref(a.id, "questions") : `${base}/assessments` });
    }
    // Classwork
    for (const t of c.tasks) {
      const allowed = t.createdBy === me.id || (role === "student" && !!myPlacement && same(t.yearGroup, myPlacement.yearGroup) && same(t.className, myPlacement.className));
      if (allowed && match(t.title, t.subject)) out.push({ kind: "Classwork", title: t.title, sub: `${t.subject} · ${t.className} · due ${t.dueDate}`, href: role === "student" ? `${base}/assignments` : `${base}/classwork` });
    }
    // Resources
    for (const r of c.resources) {
      const allowed = r.createdBy === me.id || (role === "student" && !!myPlacement && same(r.yearGroup, myPlacement.yearGroup) && (!r.className || same(r.className, myPlacement.className)));
      if (allowed && match(r.title, r.subject, r.description)) out.push({ kind: "Resource", title: r.title, sub: `${r.subject} · ${r.createdByName}`, href: `${base}/resources` });
    }
    // Groups
    for (const g of c.groups) {
      const allowed = g.memberIds.includes(me.id) || g.createdBy === me.id || role === "admin";
      if (allowed && match(g.title, g.purpose, g.subject)) out.push({ kind: "Group", title: g.title, sub: `${g.kind === "project" ? "Group project" : "Group study"} · ${groupIsActive(g) ? "active" : "archived"}`, href: groupHref(g.id) });
    }
    // Notices
    for (const n of c.notices) if (noticeVisibleTo(n, me, c.assignments, c.guardianLinks) && match(n.title, n.body)) out.push({ kind: "Notice", title: n.title, sub: n.createdByName, href: `${base}/notices` });
    // Events
    for (const e of c.events) if (eventVisibleTo(e, me, c.assignments) && match(e.title, e.location)) out.push({ kind: "Event", title: e.title, sub: `${nice(e.date)}${e.start ? ` · ${e.start}` : ""}${e.location ? ` · ${e.location}` : ""}` });
    return out.slice(0, 12);
  }, [q, c, pages, myClass, myTeaching, myPlacement, studentsIn]);

  return <div className="search-box" ref={ref}>
    <label className="student-search"><Search /><input aria-label="Search" placeholder={placeholder} value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); if (e.key === "Enter" && hits[0]?.href) window.location.href = hits[0].href; }} />{q && <button type="button" className="search-clear" aria-label="Clear search" onClick={() => setQ("")}><X /></button>}</label>
    {open && q.trim().length >= 2 && <div className="search-pop" role="listbox">
      {hits.length ? hits.map((h, i) => { const Icon = KIND_ICON[h.kind] ?? Search; const inner = <><Icon /><span><b>{h.title}</b><small>{h.kind} · {h.sub}</small></span></>;
        return h.href ? <a key={i} href={h.href} role="option">{inner}</a> : <div key={i} className="search-row">{inner}</div>; })
        : <p className="muted">No results for “{q}”.</p>}
    </div>}
  </div>;
}

// ---------- events ----------

export function useVisibleEvents() {
  const { events, user, assignments } = useContent();
  return user ? events.filter((e) => eventVisibleTo(e, user, assignments)).sort((a, b) => a.date.localeCompare(b.date) || (a.start ?? "").localeCompare(b.start ?? "")) : [];
}

const AUD: Record<EventAudience, string> = { everyone: "Everyone", staff: "Staff only", year: "One year group" };

export function EventsManager({ scope }: { scope: "admin" | "year-admin" }) {
  const { years } = useContent();
  const { year } = useSelectedYear();
  const events = useVisibleEvents();
  const { user } = useSession();
  const [open, setOpen] = useState(false);
  const [aud, setAud] = useState<EventAudience>(scope === "admin" ? "everyone" : "year");
  const [error, setError] = useState("");
  const upcoming = events.filter((e) => e.date >= today()), past = events.filter((e) => e.date < today()).reverse();
  const yearChoices = scope === "admin" ? years.map((y) => y.name) : user?.yearGroups ?? [];
  const row = (e: SchoolEvent) => <li key={e.id}><span className="date-chip"><small>{new Date(e.date + "T00:00:00").toLocaleDateString(undefined, { weekday: "short" })}</small><b>{new Date(e.date + "T00:00:00").toLocaleDateString(undefined, { day: "numeric", month: "short" })}</b></span>
    <span><b>{e.title}</b><small>{[e.start && `${e.start}${e.end ? `–${e.end}` : ""}`, e.location, e.audience === "year" ? e.yearGroup : AUD[e.audience]].filter(Boolean).join(" · ")}</small></span>
    {(e.createdBy === user?.id || user?.roles.includes("admin")) && <button type="button" className="icon-btn" aria-label={`Delete ${e.title}`} onClick={() => deleteEvent(e.id)}><Trash2 /></button>}</li>;
  return <div className="years-tool">
    <div className="q-add"><span className="q-total">{upcoming.length} upcoming</span><button type="button" className="role-primary-action as-button" onClick={() => setOpen(true)}><Plus /> Add event</button></div>
    {upcoming.length ? <ul className="date-list">{upcoming.map(row)}</ul> : <Empty>No upcoming events.</Empty>}
    {past.length > 0 && <details className="past-events"><summary>Past events ({past.length})</summary><ul className="date-list">{past.map(row)}</ul></details>}
    {open && <Modal title="Add event" onClose={() => setOpen(false)}>
      <form className="admin-form modal-form" onSubmit={(e: FormEvent<HTMLFormElement>) => {
        e.preventDefault(); const d = new FormData(e.currentTarget);
        const r = createEvent({ title: String(d.get("title")), date: String(d.get("date")), start: String(d.get("start")), end: String(d.get("end")), location: String(d.get("location")), audience: aud, yearGroup: String(d.get("year") ?? year ?? "") });
        if (!r.ok) setError(r.error); else { setError(""); setOpen(false); }
      }}>
        <label>Title<input name="title" placeholder="e.g. Parent meeting" required /></label>
        <div className="form-row"><label>Date<input name="date" type="date" defaultValue={today()} required /></label><label>Location (optional)<input name="location" placeholder="e.g. Main hall" /></label></div>
        <div className="form-row"><label>Starts (optional)<input name="start" type="time" /></label><label>Ends (optional)<input name="end" type="time" /></label></div>
        {scope === "admin" && <div className="access-segment small" role="radiogroup" aria-label="Who sees it">{(Object.keys(AUD) as EventAudience[]).map((a) => <button type="button" key={a} role="radio" aria-checked={aud === a} className={aud === a ? "active" : ""} onClick={() => setAud(a)}>{AUD[a]}</button>)}</div>}
        {aud === "year" && <label>Year group<select name="year" className="select" defaultValue={scope === "year-admin" ? year ?? "" : yearChoices[0]}>{yearChoices.map((y) => <option key={y} value={y}>{y}</option>)}</select></label>}
        <button type="submit" className="role-primary-action">Add event</button>
        {error && <p className="auth-status">{error}</p>}
      </form>
    </Modal>}
  </div>;
}

export function TodaySchedule() {
  const events = useVisibleEvents().filter((e) => e.date === today());
  if (!events.length) return <Empty>Nothing scheduled today.</Empty>;
  return <ul className="date-list">{events.map((e) => <li key={e.id}><span className="date-chip"><small>{e.start ? "Starts" : "All"}</small><b>{e.start ?? "day"}</b></span><span><b>{e.title}</b><small>{e.location ? <><MapPin className="inline-icon" /> {e.location}</> : AUD[e.audience]}{e.end ? ` · until ${e.end}` : ""}</small></span></li>)}</ul>;
}

// ---------- record requests ----------

const REQ: Record<RecordRequestKind, string> = { name: "Name correction", class: "Class change", details: "Personal details", other: "Something else" };

export function StudentRecordRequests() {
  const { recordRequests, user } = useContent();
  const [kind, setKind] = useState<RecordRequestKind>("name");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  if (!user) return null;
  const mine = recordRequests.filter((r) => r.studentId === user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return <div className="years-tool">
    <form className="admin-form" onSubmit={(e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const d = new FormData(e.currentTarget); const r = createRecordRequest({ kind, details: String(d.get("details")), newName: String(d.get("newName") ?? "") }); setMsg(r.ok ? { ok: true, text: "Request sent to your admin." } : { ok: false, text: r.error }); if (r.ok) e.currentTarget.reset(); }}>
      <div className="access-segment small methods" role="radiogroup" aria-label="Request type">{(Object.keys(REQ) as RecordRequestKind[]).map((k) => <button type="button" key={k} role="radio" aria-checked={kind === k} className={kind === k ? "active" : ""} onClick={() => setKind(k)}>{REQ[k]}</button>)}</div>
      {kind === "name" && <label>Correct full name<input name="newName" placeholder="As it should appear" /></label>}
      <label>{kind === "name" ? "Reason (optional)" : "What needs changing?"}<textarea name="details" className="q-prompt" rows={3} placeholder="Explain the change" /></label>
      <button type="submit" className="role-primary-action">Send request</button>
      {msg && <p className={`auth-status ${msg.ok ? "ok" : ""}`}>{msg.text}</p>}
    </form>
    {mine.length > 0 && <ul className="plain-list">{mine.map((r) => <li key={r.id}><b>{REQ[r.kind]}</b><span>{r.newName ?? r.details}</span><span className={`status-pill ${r.status === "approved" ? "approved" : r.status === "declined" ? "in-review" : ""}`}>{r.status === "open" ? "Waiting" : r.status === "approved" ? "Approved" : "Declined"}{r.note ? ` · ${r.note}` : ""}</span></li>)}</ul>}
  </div>;
}

export function AdminRecordRequests() {
  const { recordRequests } = useContent();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const list = [...recordRequests].sort((a, b) => Number(a.status !== "open") - Number(b.status !== "open") || b.createdAt.localeCompare(a.createdAt));
  if (!list.length) return <Empty>No record requests.</Empty>;
  return <div className="role-table-wrap"><table className="role-table">
    <thead><tr><th>Student</th><th>Request</th><th>Details</th><th>Status</th><th></th></tr></thead>
    <tbody>{list.map((r) => <tr key={r.id}><td><b>{r.studentName}</b></td><td>{REQ[r.kind]}</td><td>{r.newName ? <>New name: <b>{r.newName}</b>{r.details ? ` · ${r.details}` : ""}</> : r.details}</td>
      <td><span className={`status-pill ${r.status === "approved" ? "approved" : r.status === "declined" ? "in-review" : ""}`}>{r.status === "open" ? "Waiting" : r.status === "approved" ? "Approved" : "Declined"}</span>{r.note && <small className="muted"> · {r.note}</small>}</td>
      <td>{r.status === "open" && <span className="row-actions"><input className="note-input" placeholder="Note (optional)" value={notes[r.id] ?? ""} onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })} aria-label="Note" />
        <button type="button" className="approve-btn" onClick={() => decideRecordRequest(r.id, true, notes[r.id] ?? "")}><Check /> {r.kind === "name" ? "Approve & update" : "Mark done"}</button>
        <button type="button" className="dev-secondary danger" onClick={() => decideRecordRequest(r.id, false, notes[r.id] ?? "")}>Decline</button></span>}</td></tr>)}</tbody>
  </table></div>;
}

export function OpenRequestCount() {
  const { recordRequests, user } = useContent();
  if (!user) return <>—</>;
  return <>{recordRequests.filter((r) => r.status === "open").length}</>;
}

// ---------- exam board tiles ----------

export function ExamTiles() {
  const { assessments, attempts } = useContent();
  const exams = assessments.filter((a) => a.kind === "exam" && a.status === "approved");
  const subs = (id: string) => attempts.filter((t) => t.assessmentId === id && t.submittedAt);
  const toMark = exams.filter((a) => subs(a.id).some((t) => attemptScore(a, t).unmarked > 0)).length;
  const toRelease = exams.filter((a) => subs(a.id).length > 0 && !a.resultsPublished).length;
  return <>
    <a href="/platform/exam-board/results" className="link-tile"><ClipboardList /><span><b>{toMark} {toMark === 1 ? "exam" : "exams"} with answers to mark</b><small>Short answers waiting for a marker</small></span><ChevronRight /></a>
    <a href="/platform/exam-board/results" className="link-tile"><FileText /><span><b>{toRelease} result {toRelease === 1 ? "release" : "releases"} pending</b><small>Exams with submissions not yet published</small></span><ChevronRight /></a>
  </>;
}

// ---------- notifications ----------

type Note = { id: string; text: string; sub: string; at: string; href?: string; icon: typeof Bell };

/** Everything new for the signed-in person, newest first. "Unread" = newer than when they last opened the bell. */
export function useNotifications() {
  const c = useContent();
  const { myPlacement, myClass, myTeaching } = usePlacement();
  return useMemo(() => {
    const me = c.user, role = c.role;
    if (!me || !role) return { list: [] as Note[], unread: 0 };
    const base = `/platform/${role}`;
    const out: Note[] = [];
    const inMyClass = (y: string, cls?: string) => !!myPlacement && same(y, myPlacement.yearGroup) && (!cls || same(cls, myPlacement.className));
    for (const m of c.dms) if (m.toId === me.id) { const from = institutionUsers(me.institutionId).find((u) => u.id === m.fromId); out.push({ id: m.id, text: `Message from ${from?.name ?? "someone"}`, sub: m.text.slice(0, 60), at: m.createdAt, href: `${base}/messages`, icon: MessageSquare }); }
    for (const e of c.events) if (eventVisibleTo(e, me, c.assignments) && e.date >= today()) out.push({ id: e.id, text: `Event: ${e.title}`, sub: `${nice(e.date)}${e.start ? ` · ${e.start}` : ""}`, at: e.createdAt, icon: CalendarDays });
    for (const n of c.notices) if (n.createdBy !== me.id && noticeVisibleTo(n, me, c.assignments, c.guardianLinks)) out.push({ id: n.id, text: `Notice: ${n.title}`, sub: n.createdByName, at: n.createdAt, href: `${base}/notices`, icon: Megaphone });
    if (role === "guardian") {
      for (const l of c.guardianLinks) if (l.guardianId === me.id && l.status === "active" && l.share.results)
        for (const t of c.attempts) if (t.studentId === l.studentId && t.submittedAt) { const a = c.assessments.find((x) => x.id === t.assessmentId); if (a && a.kind !== "mock" && a.resultsPublished && a.publishedAt) out.push({ id: "r" + a.id + l.studentId, text: `${l.studentName}: results published for ${a.title}`, sub: a.subject, at: a.publishedAt, href: `${base}/results`, icon: FileText }); }
    }
    if (role === "student") {
      for (const l of c.guardianLinks) if (l.studentId === me.id && l.requestedBy === "student" && l.decidedAt) out.push({ id: "gl" + l.id, text: `Guardian link for ${l.guardianName} ${l.status === "declined" ? "declined" : "approved"}`, sub: l.note ?? "", at: l.decidedAt, href: `${base}/profile`, icon: UserRound });
      for (const a of c.assessments) if (isForStudent(a, me.id, c.assignments) && a.createdBy !== me.id) out.push({ id: a.id, text: `New ${a.kind === "exam" ? "exam" : a.kind === "mock" ? "mock test" : "school test"}: ${a.title}`, sub: `${a.subject} · ${nice(a.date)}`, at: a.createdAt, href: `${base}/assessments`, icon: ClipboardList });
      for (const t of c.attempts) if (t.studentId === me.id && t.submittedAt) { const a = c.assessments.find((x) => x.id === t.assessmentId); if (a?.resultsPublished && a.publishedAt) out.push({ id: "r" + a.id, text: `Results published: ${a.title}`, sub: "See your score", at: a.publishedAt, href: assessmentHref(a.id, "result"), icon: FileText }); }
      for (const t of c.tasks) if (inMyClass(t.yearGroup, t.className)) out.push({ id: t.id, text: `New classwork: ${t.title}`, sub: `${t.subject} · due ${nice(t.dueDate)}`, at: t.createdAt, href: `${base}/assignments`, icon: FileText });
      for (const s of c.submissions) if (s.studentId === me.id && s.returnedAt) out.push({ id: "w" + s.id, text: "Classwork marked", sub: `Mark ${s.mark}`, at: s.returnedAt, href: `${base}/assignments`, icon: Check });
      for (const r of c.resources) if (inMyClass(r.yearGroup, r.className)) out.push({ id: r.id, text: `New resource: ${r.title}`, sub: r.createdByName, at: r.createdAt, href: `${base}/resources`, icon: FolderOpen });
      for (const g of c.groups) if (g.memberIds.includes(me.id) && g.createdBy !== me.id) out.push({ id: g.id, text: g.kind === "project" ? `Group project assigned: ${g.title}` : `Added to group: ${g.title}`, sub: g.createdByName, at: g.startsAt, href: groupHref(g.id), icon: Layers3 });
      for (const r of c.recordRequests) if (r.studentId === me.id && r.decidedAt) out.push({ id: r.id, text: `Record request ${r.status}`, sub: r.note ?? "", at: r.decidedAt, href: `${base}/profile`, icon: UserRound });
    }
    if (role === "subject-teacher" || role === "class-teacher") {
      for (const t of c.attempts) { const a = c.assessments.find((x) => x.id === t.assessmentId); if (a?.createdBy === me.id && t.submittedAt) out.push({ id: t.id, text: `${t.studentName} submitted ${a.title}`, sub: "Open marking", at: t.submittedAt, href: assessmentHref(a.id, "marking"), icon: ClipboardList }); }
      for (const s of c.submissions) { const t = c.tasks.find((x) => x.id === s.taskId); if (t?.createdBy === me.id) out.push({ id: s.id, text: `${s.studentName} handed in ${t.title}`, sub: s.late ? "Late" : "On time", at: s.submittedAt, href: `${base}/classwork`, icon: FileText }); }
      for (const g of c.groups) if (g.createdBy === me.id && g.submission) out.push({ id: "g" + g.id, text: `Group submitted ${g.title}`, sub: g.submission.submittedByName, at: g.submission.submittedAt, href: groupHref(g.id), icon: Layers3 });
      void myClass; void myTeaching;
    }
    if (role === "exam-board") {
      for (const a of c.assessments) if (a.kind === "exam" && a.status === "in-review") out.push({ id: a.id, text: `Exam awaiting approval: ${a.title}`, sub: a.createdByName, at: a.createdAt, href: `${base}/papers`, icon: ClipboardList });
      for (const i of c.incidents) if (i.status === "open") out.push({ id: i.id, text: `Incident: ${i.studentName}`, sub: i.type, at: i.at, href: `${base}/incidents`, icon: Bell });
    }
    if (role === "admin") {
      for (const l of c.guardianLinks) if (l.status === "requested") out.push({ id: l.id, text: `Guardian link request from ${l.studentName}`, sub: l.guardianName, at: l.createdAt, href: `${base}/guardians`, icon: UserRound });
      for (const r of c.recordRequests) if (r.status === "open") out.push({ id: r.id, text: `Record request from ${r.studentName}`, sub: r.kind, at: r.createdAt, href: `${base}/students`, icon: UserRound });
      for (const p of c.payments) if (p.status === "pending") out.push({ id: p.id, text: "Payment to verify", sub: p.reference ?? p.method, at: p.createdAt, href: `${base}/finance`, icon: FileText });
      for (const a of c.assessments) if (a.kind === "school-test") out.push({ id: a.id, text: `School test filed: ${a.title}`, sub: a.createdByName, at: a.createdAt, href: `${base}/assessments`, icon: ClipboardList });
    }
    if (role === "year-admin") {
      for (const a of c.assessments) if (a.kind !== "mock" && (me.yearGroups ?? []).some((y) => same(y, a.yearGroup))) out.push({ id: a.id, text: `${a.kind === "exam" ? "Exam" : "School test"} in your year: ${a.title}`, sub: a.createdByName, at: a.createdAt, href: `${base}/assessments`, icon: ClipboardList });
    }
    out.sort((a, b) => b.at.localeCompare(a.at));
    const seen = me.notificationsSeenAt ?? "";
    return { list: out.slice(0, 15), unread: out.filter((n) => n.at > seen).length, seen };
  }, [c, myPlacement, myClass, myTeaching]);
}

export function NotificationBell() {
  const { list, unread, seen } = useNotifications() as { list: Note[]; unread: number; seen?: string };
  const [open, setOpen] = useState(false);
  const [seenAtOpen, setSeenAtOpen] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    window.addEventListener("mousedown", close); return () => window.removeEventListener("mousedown", close);
  }, [open]);
  return <div className="user-menu" ref={ref}>
    <button type="button" className="bell-button" aria-label={`Notifications${unread ? ` (${unread} new)` : ""}`} aria-expanded={open} onClick={() => { if (!open) { setSeenAtOpen(seen ?? ""); markNotificationsSeen(); } setOpen(!open); }}><Bell />{unread > 0 && <i className="bell-count">{unread > 9 ? "9+" : unread}</i>}</button>
    {open && <div className="user-menu-pop notif-pop">
      <p><b>Notifications</b></p>
      {list.length ? list.map((n) => { const Icon = n.icon; const inner = <><Icon /><span><b>{n.text}</b><small>{n.sub}{n.sub ? " · " : ""}{new Date(n.at).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</small></span>{n.at > seenAtOpen && <i className="new-dot" />}</>;
        return n.href ? <a key={n.id + n.text} className="notif-row" href={n.href}>{inner}</a> : <div key={n.id + n.text} className="notif-row">{inner}</div>; })
        : <p><small>You’re all caught up.</small></p>}
    </div>}
  </div>;
}
