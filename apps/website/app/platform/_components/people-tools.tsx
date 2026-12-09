"use client";
// Placing people: students in classes, class teachers, subject teachers.
import { useState } from "react";
import { Plus, Trash2, UserRound, UsersRound, X } from "lucide-react";
import { addTeaching, institutionUsers, placeStudent, removeAssignment, setClassTeacher, type Assignment, type User } from "@/lib/demo-store";
import { useSelectedYear, useSession } from "./session";
import { Empty, Modal, useContent } from "./base";

const same = (a?: string, b?: string) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();

/** Everything about where people sit, with helpers used across pages. */
export function usePlacement() {
  const { assignments, institution, user, years } = useContent();
  const people = institution ? institutionUsers(institution.id) : [];
  const byId = (uid: string) => people.find((p) => p.id === uid);
  const studentsIn = (year: string, cls?: string) => assignments
    .filter((a) => a.kind === "student" && same(a.yearGroup, year) && (!cls || same(a.className, cls)))
    .map((a) => ({ a, u: byId(a.userId) })).filter((x): x is { a: Assignment; u: User } => !!x.u)
    .sort((x, y) => x.u.name.localeCompare(y.u.name));
  const placementOf = (uid: string) => assignments.find((a) => a.kind === "student" && a.userId === uid);
  const classTeacherOf = (year: string, cls: string) => { const a = assignments.find((x) => x.kind === "class-teacher" && same(x.yearGroup, year) && same(x.className, cls)); return a ? byId(a.userId) : undefined; };
  const teachingIn = (year: string, cls: string) => assignments.filter((x) => x.kind === "subject-teacher" && same(x.yearGroup, year) && same(x.className, cls));
  const myClass = user ? assignments.find((a) => a.kind === "class-teacher" && a.userId === user.id) : undefined;
  const myTeaching = user ? assignments.filter((a) => a.kind === "subject-teacher" && a.userId === user.id) : [];
  const myPlacement = user ? placementOf(user.id) : undefined;
  return { people, years, assignments, byId, studentsIn, placementOf, classTeacherOf, teachingIn, myClass, myTeaching, myPlacement, user };
}

// ---------- Admin: manage a class ----------

export function ClassManagerButton({ year, cls }: { year: string; cls: string }) {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className="dev-secondary" onClick={() => setOpen(true)}><UsersRound /> Manage {cls}</button>
    {open && <Modal title={`${year} · ${cls}`} onClose={() => setOpen(false)}><ClassManager year={year} cls={cls} /></Modal>}
  </>;
}

function ClassManager({ year, cls }: { year: string; cls: string }) {
  const { people, studentsIn, classTeacherOf, teachingIn, placementOf, byId } = usePlacement();
  const { subjects } = useContent();
  const [studentId, setStudentId] = useState("");
  const [teach, setTeach] = useState({ userId: "", subject: "" });
  const classTeachers = people.filter((p) => p.roles.includes("class-teacher"));
  const subjectTeachers = people.filter((p) => p.roles.includes("subject-teacher"));
  const inClass = studentsIn(year, cls);
  const available = people.filter((p) => p.roles.includes("student") && !inClass.some((x) => x.u.id === p.id));
  const ct = classTeacherOf(year, cls);

  return <div className="manager">
    <section>
      <h3 className="list-title"><UserRound /> Class teacher</h3>
      <select className="select" value={ct?.id ?? ""} onChange={(e) => setClassTeacher(year, cls, e.target.value)} aria-label="Class teacher">
        <option value="">No class teacher</option>
        {classTeachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
      </select>
      {!classTeachers.length && <p className="form-note">No class teachers yet. Teachers sign up with your teacher access code and choose “Class teacher”.</p>}
    </section>

    <section>
      <h3 className="list-title"><UsersRound /> Students ({inClass.length})</h3>
      <form className="inline-form small" onSubmit={(e) => { e.preventDefault(); if (studentId) { placeStudent(studentId, year, cls); setStudentId(""); } }}>
        <select className="select" value={studentId} onChange={(e) => setStudentId(e.target.value)} aria-label="Add student">
          <option value="">Add a student…</option>
          {available.map((s) => { const p = placementOf(s.id); return <option key={s.id} value={s.id}>{s.name}{p ? ` (now in ${p.className}, will move)` : ""}</option>; })}
        </select>
        <button type="submit" className="dev-secondary" disabled={!studentId}><Plus /> Add</button>
      </form>
      {inClass.length ? <div className="year-chips">{inClass.map(({ u }) => <span key={u.id} className="year-chip">{u.name}<button type="button" aria-label={`Remove ${u.name} from ${cls}`} onClick={() => placeStudent(u.id, "", "")}><X /></button></span>)}</div> : <p className="form-note">No students in this class yet.</p>}
    </section>

    <section>
      <h3 className="list-title"><UsersRound /> Subject teachers</h3>
      <form className="inline-form small" onSubmit={(e) => { e.preventDefault(); if (teach.userId && teach.subject) { addTeaching(teach.userId, teach.subject, year, cls); setTeach({ userId: "", subject: "" }); } }}>
        <select className="select" value={teach.subject} onChange={(e) => setTeach({ ...teach, subject: e.target.value })} aria-label="Subject">
          <option value="">Subject…</option>{subjects.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
        </select>
        <select className="select" value={teach.userId} onChange={(e) => setTeach({ ...teach, userId: e.target.value })} aria-label="Teacher">
          <option value="">Teacher…</option>{subjectTeachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <button type="submit" className="dev-secondary" disabled={!teach.userId || !teach.subject}><Plus /> Assign</button>
      </form>
      {!subjects.length && <p className="form-note">Add subjects in Academics first.</p>}
      {teachingIn(year, cls).length ? <ul className="plain-list">{teachingIn(year, cls).map((a) => <li key={a.id}><b>{a.subject}</b><span>{byId(a.userId)?.name ?? "—"}</span><button type="button" className="icon-btn" aria-label="Remove" onClick={() => removeAssignment(a.id)}><Trash2 /></button></li>)}</ul> : <p className="form-note">No subject teachers assigned.</p>}
    </section>
  </div>;
}

/** Summary line on each class in Years & classes. */
export function ClassSummary({ year, cls }: { year: string; cls: string }) {
  const { studentsIn, classTeacherOf, teachingIn } = usePlacement();
  const ct = classTeacherOf(year, cls);
  return <small className="class-summary">{studentsIn(year, cls).length} students · {ct ? ct.name : "no class teacher"} · {teachingIn(year, cls).length} subjects</small>;
}

/** Students page: move a student to a class. */
export function StudentClassSelect({ userId }: { userId: string }) {
  const { years, placementOf } = usePlacement();
  const p = placementOf(userId);
  const value = p ? `${p.yearGroup}|${p.className}` : "";
  return <select className="select small" value={value} onChange={(e) => { const [y, c] = e.target.value.split("|"); placeStudent(userId, y ?? "", c ?? ""); }} aria-label="Class">
    <option value="">Not placed</option>
    {years.map((y) => <optgroup key={y.id} label={y.name}>{y.classes.map((c) => <option key={c} value={`${y.name}|${c}`}>{c}</option>)}</optgroup>)}
  </select>;
}

// ---------- Teacher & year admin views ----------

export function MyClassRoster({ compact = false }: { compact?: boolean }) {
  const { myClass, studentsIn } = usePlacement();
  const { attendance } = useContent();
  if (!myClass) return <Empty>Your admin hasn’t assigned you a class yet.</Empty>;
  const rows = studentsIn(myClass.yearGroup, myClass.className);
  if (!rows.length) return <Empty>No students in {myClass.className} yet.</Empty>;
  const rate = (uid: string) => {
    const days = attendance.filter((r) => same(r.className, myClass.className) && same(r.yearGroup, myClass.yearGroup) && r.marks[uid]);
    if (!days.length) return "—";
    return Math.round((days.filter((r) => r.marks[uid] !== "absent").length / days.length) * 100) + "%";
  };
  return <div className="role-table-wrap"><table className="role-table">
    <thead><tr><th>Name</th>{!compact && <th>Email</th>}<th>Attendance</th></tr></thead>
    <tbody>{rows.map(({ u }) => <tr key={u.id}><td><b>{u.name}</b></td>{!compact && <td>{u.email}</td>}<td>{rate(u.id)}</td></tr>)}</tbody>
  </table></div>;
}

export function MyClassLabel() {
  const { myClass } = usePlacement();
  return <>{myClass ? `${myClass.yearGroup} · ${myClass.className}` : "No class assigned"}</>;
}

export function MyTeaching() {
  const { myTeaching, studentsIn } = usePlacement();
  if (!myTeaching.length) return <Empty>Your admin hasn’t assigned you any classes yet.</Empty>;
  return <div className="role-table-wrap"><table className="role-table">
    <thead><tr><th>Class</th><th>Subject</th><th>Year</th><th>Students</th></tr></thead>
    <tbody>{myTeaching.map((a) => <tr key={a.id}><td><b>{a.className}</b></td><td>{a.subject}</td><td>{a.yearGroup}</td><td>{studentsIn(a.yearGroup, a.className).length}</td></tr>)}</tbody>
  </table></div>;
}

export function MySubjects() {
  const { myTeaching } = usePlacement();
  const subjects = [...new Set(myTeaching.map((a) => a.subject!))];
  if (!subjects.length) return <Empty>Your admin hasn’t assigned you any subjects yet.</Empty>;
  return <div className="year-chips big">{subjects.map((s) => <span key={s} className="year-chip">{s} · {myTeaching.filter((a) => a.subject === s).map((a) => a.className).join(", ")}</span>)}</div>;
}

export function YearStudents() {
  const { year } = useSelectedYear();
  const { studentsIn } = usePlacement();
  if (!year) return <Empty>No year assigned.</Empty>;
  const rows = studentsIn(year);
  if (!rows.length) return <Empty>No students placed in {year} yet.</Empty>;
  return <div className="role-table-wrap"><table className="role-table">
    <thead><tr><th>Name</th><th>Class</th><th>Email</th></tr></thead>
    <tbody>{rows.map(({ u, a }) => <tr key={u.id}><td><b>{u.name}</b></td><td>{a.className}</td><td>{u.email}</td></tr>)}</tbody>
  </table></div>;
}

export function YearClasses() {
  const { year } = useSelectedYear();
  const { years, studentsIn, classTeacherOf, teachingIn } = usePlacement();
  const y = years.find((x) => same(x.name, year ?? ""));
  if (!y || !y.classes.length) return <Empty>No classes in {year ?? "your year"} yet.</Empty>;
  return <div className="role-table-wrap"><table className="role-table">
    <thead><tr><th>Class</th><th>Class teacher</th><th>Students</th><th>Subjects</th></tr></thead>
    <tbody>{y.classes.map((c) => <tr key={c}><td><b>{c}</b></td><td>{classTeacherOf(y.name, c)?.name ?? "—"}</td><td>{studentsIn(y.name, c).length}</td><td>{teachingIn(y.name, c).map((a) => a.subject).join(", ") || "—"}</td></tr>)}</tbody>
  </table></div>;
}

export function YearTeachers() {
  const { year } = useSelectedYear();
  const { assignments, byId } = usePlacement();
  const rows = assignments.filter((a) => (a.kind === "class-teacher" || a.kind === "subject-teacher") && same(a.yearGroup, year ?? ""));
  if (!rows.length) return <Empty>No teachers assigned to {year ?? "your year"} yet.</Empty>;
  return <div className="role-table-wrap"><table className="role-table">
    <thead><tr><th>Teacher</th><th>Role</th><th>Class</th><th>Subject</th></tr></thead>
    <tbody>{rows.map((a) => <tr key={a.id}><td><b>{byId(a.userId)?.name ?? "—"}</b></td><td>{a.kind === "class-teacher" ? "Class teacher" : "Subject teacher"}</td><td>{a.className}</td><td>{a.subject ?? "—"}</td></tr>)}</tbody>
  </table></div>;
}

export function StudentPlacementLabel() {
  const { myPlacement } = usePlacement();
  const { user } = useSession();
  if (!user) return null;
  return <>{myPlacement ? `${myPlacement.yearGroup} · ${myPlacement.className}` : "Not placed in a class yet"}</>;
}

export type PlacementCount = "my-class-students" | "my-classes" | "my-students" | "year-students" | "year-classes" | "year-staff";
export function PlacementCountValue({ of }: { of: PlacementCount }) {
  const { myClass, myTeaching, studentsIn, years, assignments, user } = usePlacement();
  const { year } = useSelectedYear();
  if (!user) return <>—</>;
  switch (of) {
    case "my-class-students": return <>{myClass ? studentsIn(myClass.yearGroup, myClass.className).length : "—"}</>;
    case "my-classes": return <>{myTeaching.length ? new Set(myTeaching.map((a) => a.yearGroup + a.className)).size : 0}</>;
    case "my-students": return <>{new Set(myTeaching.flatMap((a) => studentsIn(a.yearGroup, a.className).map((x) => x.u.id))).size}</>;
    case "year-students": return <>{year ? studentsIn(year).length : "—"}</>;
    case "year-classes": return <>{years.find((y) => same(y.name, year ?? ""))?.classes.length ?? 0}</>;
    case "year-staff": return <>{new Set(assignments.filter((a) => a.kind !== "student" && same(a.yearGroup, year ?? "")).map((a) => a.userId)).size}</>;
  }
}
