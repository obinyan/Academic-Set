"use client";
// Timetables: the admin (or a year admin for their years) builds each class's week; everyone else sees their own view.
import { useState, type FormEvent } from "react";
import { Clock, MapPin, Plus, Trash2 } from "lucide-react";
import { deleteLesson, saveLesson, type Lesson, type Weekday } from "@/lib/demo-store";
import { useSelectedYear } from "./session";
import { Empty, Modal, useContent } from "./base";
import { usePlacement } from "./people-tools";

const DAYS: { n: Weekday; label: string }[] = [{ n: 1, label: "Monday" }, { n: 2, label: "Tuesday" }, { n: 3, label: "Wednesday" }, { n: 4, label: "Thursday" }, { n: 5, label: "Friday" }];
const same = (a?: string, b?: string) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();
const todayN = () => new Date().getDay() as number; // 0 = Sunday

function Grid({ lessons, show, onPick }: { lessons: Lesson[]; show: "teacher" | "class"; onPick?: (l: Lesson) => void }) {
  const { byId } = usePlacement();
  return <div className="tt-grid">{DAYS.map((d) => {
    const list = lessons.filter((l) => l.day === d.n).sort((a, b) => a.start.localeCompare(b.start));
    return <div key={d.n} className={`tt-day ${todayN() === d.n ? "today" : ""}`}>
      <h4>{d.label}{todayN() === d.n && <small>Today</small>}</h4>
      {list.length ? list.map((l) => {
        const inner = <><b>{l.subject}</b><small><Clock /> {l.start}–{l.end}</small><small>{show === "teacher" ? `${l.className} · ${l.yearGroup}` : byId(l.teacherId ?? "")?.name ?? "No teacher"}</small>{l.room && <small><MapPin /> {l.room}</small>}</>;
        return onPick ? <button type="button" key={l.id} className="tt-lesson" onClick={() => onPick(l)}>{inner}</button> : <div key={l.id} className="tt-lesson">{inner}</div>;
      }) : <span className="tt-free">No lessons</span>}
    </div>;
  })}</div>;
}

// ---------- editor ----------

export function TimetableEditor({ scope }: { scope: "admin" | "year-admin" }) {
  const { years, lessons } = useContent();
  const { year: myYear } = useSelectedYear();
  const choices = years.filter((y) => scope === "admin" || same(y.name, myYear ?? "")).flatMap((y) => y.classes.map((c) => ({ year: y.name, cls: c })));
  const [sel, setSel] = useState("");
  const [editing, setEditing] = useState<Partial<Lesson> | null>(null);
  const current = choices.find((c) => `${c.year}|${c.cls}` === sel) ?? choices[0];
  if (!current) return <Empty>{scope === "admin" ? "Add years and classes first (Years & classes)." : "There are no classes in your year yet."}</Empty>;
  const classLessons = lessons.filter((l) => same(l.yearGroup, current.year) && same(l.className, current.cls));

  return <div className="tt-editor">
    <div className="register-bar">
      <select className="select" value={`${current.year}|${current.cls}`} onChange={(e) => setSel(e.target.value)} aria-label="Class">
        {choices.map((c) => <option key={c.year + c.cls} value={`${c.year}|${c.cls}`}>{c.year} · {c.cls}</option>)}
      </select>
      <span>{classLessons.length} lessons a week · click a lesson to edit it</span>
      <button type="button" className="role-primary-action as-button" onClick={() => setEditing({ yearGroup: current.year, className: current.cls, day: 1, start: "08:00", end: "09:00" })}><Plus /> Add lesson</button>
    </div>
    <Grid lessons={classLessons} show="class" onPick={(l) => setEditing(l)} />
    {editing && <Modal title={editing.id ? "Edit lesson" : `Add lesson · ${current.cls}`} onClose={() => setEditing(null)}><LessonForm lesson={editing} onDone={() => setEditing(null)} /></Modal>}
  </div>;
}

function LessonForm({ lesson, onDone }: { lesson: Partial<Lesson>; onDone: () => void }) {
  const { subjects } = useContent();
  const { people, teachingIn, classTeacherOf } = usePlacement();
  const [subject, setSubject] = useState(lesson.subject ?? "");
  const [error, setError] = useState("");
  const assigned = teachingIn(lesson.yearGroup!, lesson.className!).filter((a) => !subject || same(a.subject, subject)).map((a) => a.userId);
  const ct = classTeacherOf(lesson.yearGroup!, lesson.className!);
  const teachers = people.filter((p) => p.roles.includes("subject-teacher") || p.roles.includes("class-teacher"))
    .sort((a, b) => Number(assigned.includes(b.id)) - Number(assigned.includes(a.id)));

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const r = saveLesson({ id: lesson.id, yearGroup: lesson.yearGroup!, className: lesson.className!, day: Number(d.get("day")) as Weekday, start: String(d.get("start")), end: String(d.get("end")), subject, teacherId: String(d.get("teacher")), room: String(d.get("room")) });
    if (!r.ok) return setError(r.error);
    onDone();
  }
  return <form className="admin-form modal-form" onSubmit={submit}>
    <div className="form-row">
      <label>Day<select name="day" className="select" defaultValue={lesson.day ?? 1}>{DAYS.map((d) => <option key={d.n} value={d.n}>{d.label}</option>)}</select></label>
      <label>Subject<input list="tt-subjects" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" required /></label>
    </div>
    <div className="form-row">
      <label>Starts<input name="start" type="time" defaultValue={lesson.start} required /></label>
      <label>Ends<input name="end" type="time" defaultValue={lesson.end} required /></label>
    </div>
    <div className="form-row">
      <label>Teacher<select name="teacher" className="select" defaultValue={lesson.teacherId ?? assigned[0] ?? ""}>
        <option value="">No teacher</option>
        {teachers.map((t) => <option key={t.id} value={t.id}>{t.name}{assigned.includes(t.id) ? " (teaches this)" : ct?.id === t.id ? " (class teacher)" : ""}</option>)}
      </select></label>
      <label>Room (optional)<input name="room" defaultValue={lesson.room} placeholder="e.g. Room 4" /></label>
    </div>
    <datalist id="tt-subjects">{subjects.map((s) => <option key={s.id} value={s.name} />)}</datalist>
    <p className="form-note">A-set warns you if the class or the teacher already has a lesson at that time.</p>
    <div className="q-add">
      {lesson.id && <button type="button" className="dev-secondary danger" onClick={() => { deleteLesson(lesson.id!); onDone(); }}><Trash2 /> Delete lesson</button>}
      <button type="submit" className="role-primary-action as-button">Save lesson</button>
    </div>
    {error && <p className="auth-status">{error}</p>}
  </form>;
}

// ---------- views ----------

export function TimetableView({ scope }: { scope: "student" | "teacher" | "my-class" }) {
  const { lessons } = useContent();
  const { myPlacement, myClass, user } = usePlacement();
  const place = scope === "student" ? myPlacement : scope === "my-class" ? myClass : undefined;
  if (scope !== "teacher" && !place) return <Empty>{scope === "student" ? "You haven’t been placed in a class yet." : "Your admin hasn’t assigned you a class yet."}</Empty>;
  const list = scope === "teacher" ? lessons.filter((l) => l.teacherId === user?.id) : lessons.filter((l) => same(l.yearGroup, place!.yearGroup) && same(l.className, place!.className));
  if (!list.length) return <Empty>No timetable yet. Your admin sets it up.</Empty>;
  return <Grid lessons={list} show={scope === "teacher" ? "teacher" : "class"} />;
}

export function TodayLessons({ scope }: { scope: "student" | "teacher" }) {
  const { lessons } = useContent();
  const { myPlacement, user, byId } = usePlacement();
  const d = todayN();
  if (d === 0 || d === 6) return <Empty>No lessons today. Enjoy the weekend.</Empty>;
  const list = lessons.filter((l) => l.day === d && (scope === "teacher" ? l.teacherId === user?.id : !!myPlacement && same(l.yearGroup, myPlacement.yearGroup) && same(l.className, myPlacement.className))).sort((a, b) => a.start.localeCompare(b.start));
  if (!list.length) return <Empty>No lessons scheduled today.</Empty>;
  const now = new Date().toTimeString().slice(0, 5);
  return <ul className="date-list">{list.map((l) => <li key={l.id} className={l.start <= now && now < l.end ? "now" : ""}>
    <span className="date-chip"><small>{l.start}</small><b>{l.end}</b></span>
    <span><b>{l.subject}</b><small>{scope === "teacher" ? `${l.className} · ${l.yearGroup}` : byId(l.teacherId ?? "")?.name ?? ""}{l.room ? ` · ${l.room}` : ""}</small></span>
    {l.start <= now && now < l.end && <em className="type-pill school-test">Now</em>}
  </li>)}</ul>;
}

export function LessonsTodayCount() {
  const { lessons, user } = useContent();
  if (!user) return <>—</>;
  return <>{lessons.filter((l) => l.day === todayN() && l.teacherId === user.id).length}</>;
}
