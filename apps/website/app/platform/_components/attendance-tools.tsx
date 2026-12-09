"use client";
// Attendance: the class register, charts and rates. "Late" counts as attending; "absent" does not.
import { useEffect, useState } from "react";
import { BarChart3, CalendarDays, Check, Save } from "lucide-react";
import { saveAttendance, type AttendanceMark, type AttendanceRecord } from "@/lib/demo-store";
import { useSelectedYear } from "./session";
import { Empty, useContent } from "./base";
import { usePlacement } from "./people-tools";

const same = (a?: string, b?: string) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();
const iso = (d: Date) => d.toISOString().slice(0, 10);
const today = () => iso(new Date());

/** The last `n` weekdays up to today, oldest first. */
function schoolDays(n = 5) {
  const out: string[] = [];
  const d = new Date();
  while (out.length < n) { if (d.getDay() !== 0 && d.getDay() !== 6) out.unshift(iso(d)); d.setDate(d.getDate() - 1); }
  return out;
}

function rate(records: AttendanceRecord[], studentId?: string) {
  let here = 0, total = 0;
  for (const r of records) for (const [uid, m] of Object.entries(r.marks)) {
    if (studentId && uid !== studentId) continue;
    total++; if (m !== "absent") here++;
  }
  return total ? Math.round((here / total) * 100) : null;
}

export type AttendanceScope = "class" | "year" | "institution" | "student";

function useScoped(scope: AttendanceScope) {
  const { attendance, user } = useContent();
  const { myClass, myPlacement } = usePlacement();
  const { year } = useSelectedYear();
  const filter = (r: AttendanceRecord) =>
    scope === "class" ? !!myClass && same(r.yearGroup, myClass.yearGroup) && same(r.className, myClass.className)
      : scope === "year" ? same(r.yearGroup, year ?? "")
        : scope === "student" ? !!myPlacement && same(r.yearGroup, myPlacement.yearGroup) && same(r.className, myPlacement.className) && !!user && !!r.marks[user.id]
          : true;
  return { records: attendance.filter(filter), studentId: scope === "student" ? user?.id : undefined };
}

// ---------- register ----------

export function Register() {
  const { myClass, studentsIn } = usePlacement();
  const { attendance } = useContent();
  const [date, setDate] = useState(today());
  const [marks, setMarks] = useState<Record<string, AttendanceMark>>({});
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const students = myClass ? studentsIn(myClass.yearGroup, myClass.className) : [];
  const existing = myClass ? attendance.find((r) => r.date === date && same(r.yearGroup, myClass.yearGroup) && same(r.className, myClass.className)) : undefined;

  // Load the saved register whenever the date (or saved data) changes.
  const existingKey = existing ? existing.id + JSON.stringify(existing.marks) : "";
  useEffect(() => { setMarks(existing ? { ...existing.marks } : {}); }, [date, existingKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setMsg(null); }, [date]);

  if (!myClass) return <Empty>Your admin hasn’t assigned you a class yet, so there’s no register to take.</Empty>;
  if (!students.length) return <Empty>No students in {myClass.className} yet.</Empty>;
  const done = students.filter(({ u }) => marks[u.id]).length;

  return <div className="register">
    <div className="register-bar">
      <label><CalendarDays /><input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} aria-label="Register date" /></label>
      <span>{myClass.yearGroup} · {myClass.className} · {done}/{students.length} marked{existing ? ` · saved by ${existing.takenByName}` : ""}</span>
      <button type="button" className="dev-secondary" onClick={() => setMarks(Object.fromEntries(students.map(({ u }) => [u.id, "present" as AttendanceMark])))}><Check /> Mark all present</button>
    </div>
    <ul className="register-list">{students.map(({ u }) => <li key={u.id}>
      <b>{u.name}</b>
      <div className="access-segment small register-seg" role="radiogroup" aria-label={`${u.name} attendance`}>
        {(["present", "late", "absent"] as AttendanceMark[]).map((m) => <button key={m} type="button" role="radio" aria-checked={marks[u.id] === m} className={`${marks[u.id] === m ? "active" : ""} mark-${m}`} onClick={() => { setMarks({ ...marks, [u.id]: m }); setMsg(null); }}>{m[0].toUpperCase() + m.slice(1)}</button>)}
      </div>
    </li>)}</ul>
    <div className="q-add">
      <span className="q-total">{done < students.length ? `${students.length - done} not marked yet` : "Everyone marked"}</span>
      <button type="button" className="role-primary-action as-button" disabled={done < students.length} onClick={() => { const r = saveAttendance(date, myClass.yearGroup, myClass.className, marks); setMsg(r.ok ? { ok: true, text: "Register saved." } : { ok: false, text: r.error }); }}><Save /> Save register</button>
    </div>
    {msg && <p className={`auth-status ${msg.ok ? "ok" : ""}`}>{msg.text}</p>}
  </div>;
}

// ---------- chart ----------

const COLORS = ["#4b3fd6", "#7a6ff0", "#a89ff8", "#2f8f9d", "#c06c9a", "#d49a2a"];

export function AttendanceChart({ scope, empty = "Attendance will appear here once registers are taken.", span = 5 }: { scope: AttendanceScope; empty?: string; span?: number }) {
  const { records, studentId } = useScoped(scope);
  const days = schoolDays(span);
  const label = (d: string, i: number) => span <= 5 ? new Date(d + "T00:00:00").toLocaleDateString(undefined, { weekday: "short" }) : (i % Math.ceil(span / 5) === 0 || i === days.length - 1) ? new Date(d + "T00:00:00").toLocaleDateString(undefined, { day: "numeric", month: "short" }) : "";
  // One line per class for a year; one overall line otherwise.
  const groups = scope === "year" ? [...new Set(records.map((r) => r.className))].sort() : ["All"];
  const series = groups.map((g) => ({ name: scope === "year" ? g : scope === "student" ? "You" : scope === "class" ? "Class" : "Institution", values: days.map((d) => rate(records.filter((r) => r.date === d && (g === "All" || r.className === g)), studentId)) }));
  const all = series.flatMap((s) => s.values).filter((v): v is number => v !== null);
  if (!all.length) return <div className="empty-chart"><svg viewBox="0 0 400 200" preserveAspectRatio="none" aria-hidden="true">{[0, 1, 2, 3, 4].map((i) => <line key={i} x1="0" x2="400" y1={10 + i * 45} y2={10 + i * 45} />)}</svg><div className="empty-chart-x">{days.map((d, i) => <span key={d}>{label(d, i)}</span>)}</div><p><span>{empty}</span></p></div>;
  // Round axis: 80–100, 60–100, 40–100… so ticks land on whole numbers.
  const lo = [80, 60, 40, 20, 0].find((v) => v <= Math.min(...all) - 2) ?? 0, hi = 100;
  const W = 400, H = 180, x = (i: number) => 20 + (i * (W - 40)) / (days.length - 1), y = (v: number) => 10 + ((hi - v) / (hi - lo)) * (H - 20);
  const ticks = [0, 1, 2, 3, 4].map((i) => Math.round(hi - ((hi - lo) / 4) * i));
  return <div className="att-chart">
    <div className="att-plot">
      <div className="att-y">{ticks.map((t) => <span key={t}>{t}%</span>)}</div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label="Attendance chart">
        {ticks.map((t) => <line key={t} className="grid" x1="0" x2={W} y1={y(t)} y2={y(t)} />)}
        {series.map((s, si) => {
          const pts = s.values.map((v, i) => (v === null ? null : [x(i), y(v)] as const)).filter((p): p is readonly [number, number] => !!p);
          return <g key={s.name} style={{ color: COLORS[si % COLORS.length] }}>
            <polyline points={pts.map((p) => p.join(",")).join(" ")} />
            {s.values.map((v, i) => v === null ? null : <circle key={i} cx={x(i)} cy={y(v)} r={span > 10 ? 2.5 : 4}><title>{`${s.name} · ${days[i]}: ${v}%`}</title></circle>)}
          </g>;
        })}
      </svg>
      <div className="att-x">{days.map((d, i) => <span key={d}>{label(d, i)}</span>)}</div>
    </div>
    <ul className="att-legend">{series.map((s, si) => { const r = rate(records.filter((rec) => days.includes(rec.date) && (s.name === "Class" || s.name === "You" || s.name === "Institution" || rec.className === s.name)), studentId); return <li key={s.name}><i style={{ background: COLORS[si % COLORS.length] }} />{s.name}<b>{r === null ? "—" : `${r}%`}</b></li>; })}</ul>
  </div>;
}

// ---------- numbers & lists ----------

export type AttendanceValueKey = "class-today" | "class-week" | "year-week" | "institution-week" | "student-term";
export function AttendanceValue({ of }: { of: AttendanceValueKey }) {
  const scope: AttendanceScope = of.startsWith("class") ? "class" : of.startsWith("year") ? "year" : of.startsWith("student") ? "student" : "institution";
  const { records, studentId } = useScoped(scope);
  const { user } = useContent();
  if (!user) return <>—</>;
  if (of === "class-today") {
    const r = records.find((x) => x.date === today());
    return <>{r ? `${Object.values(r.marks).filter((m) => m !== "absent").length}/${Object.keys(r.marks).length}` : "Not taken"}</>;
  }
  const days = of === "student-term" ? null : schoolDays(5);
  const v = rate(days ? records.filter((r) => days.includes(r.date)) : records, studentId);
  return <>{v === null ? "—" : `${v}%`}</>;
}

/** Students absent two or more times in the last five school days. */
export function AttendanceFollowUps() {
  const { records } = useScoped("class");
  const { byId } = usePlacement();
  const days = schoolDays(5);
  const counts: Record<string, number> = {};
  for (const r of records.filter((x) => days.includes(x.date))) for (const [uid, m] of Object.entries(r.marks)) if (m === "absent") counts[uid] = (counts[uid] ?? 0) + 1;
  const flagged = Object.entries(counts).filter(([, n]) => n >= 2);
  if (!flagged.length) return <Empty>No follow-ups.</Empty>;
  return <ul className="plain-list">{flagged.map(([uid, n]) => <li key={uid}><b>{byId(uid)?.name ?? "Student"}</b><span>absent {n} days this week</span></li>)}</ul>;
}

/** Attendance rate per year group (admin) or per class (year admin). */
export function AttendanceByGroup({ by, span = 5 }: { by: "year" | "class"; span?: number }) {
  const { attendance, years } = useContent();
  const { year } = useSelectedYear();
  const days = schoolDays(span);
  const recent = attendance.filter((r) => days.includes(r.date));
  const groups = by === "year" ? years.map((y) => ({ name: y.name, sub: `${y.classes.length} ${y.classes.length === 1 ? "class" : "classes"}`, recs: recent.filter((r) => same(r.yearGroup, y.name)) }))
    : (years.find((y) => same(y.name, year ?? ""))?.classes ?? []).map((c) => ({ name: c, sub: year ?? "", recs: recent.filter((r) => same(r.yearGroup, year ?? "") && same(r.className, c)) }));
  if (!groups.length) return <Empty>{by === "year" ? "No year groups yet." : "No classes in this year yet."}</Empty>;
  return <ul className="attention-list">{groups.map((g) => { const v = rate(g.recs); return <li key={g.name}><span className="panel-icon icon-lavender"><CalendarDays /></span><span><b>{g.name}</b><small>{g.sub}</small></span><em>{v === null ? "—" : `${v}%`}</em></li>; })}</ul>;
}

export function StudentAttendance({ childId }: { childId?: string } = {}) {
  const scoped = useScoped("student");
  const { attendance } = useContent();
  // Guardians pass their child's id; students see their own.
  const studentId = childId ?? scoped.studentId;
  const records = childId ? attendance.filter((r) => !!r.marks[childId]) : scoped.records;
  if (!studentId) return null;
  const mine = [...records].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10);
  if (!mine.length) return <Empty>{childId ? "No attendance recorded yet." : "No attendance recorded for you yet."}</Empty>;
  return <>
    <p className="muted-text">Overall attendance: <b>{rate(records, studentId)}%</b></p>
    <ul className="plain-list">{mine.map((r) => <li key={r.id}><b>{new Date(r.date + "T00:00:00").toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}</b><span className={`status-pill mark-${r.marks[studentId]}`}>{r.marks[studentId]}</span></li>)}</ul>
  </>;
}

export const RANGES = [{ days: 5, label: "This week" }, { days: 10, label: "Last 2 weeks" }, { days: 20, label: "Last 4 weeks" }];

/** Attendance chart with a working range picker (and, for the admin, the by-year breakdown for the same range). */
export function AttendancePanel({ scope, byYear = false, title, sub }: { scope: AttendanceScope; byYear?: boolean; title: string; sub: string }) {
  const [span, setSpan] = useState(5);
  return <>
    <div className="panel-heading"><span className="panel-icon icon-lavender"><BarChart3 /></span><div><h2>{title}</h2><p>{sub}</p></div><select className="select range-select" aria-label="Date range" value={span} onChange={(e) => setSpan(Number(e.target.value))}>{RANGES.map((r) => <option key={r.days} value={r.days}>{r.label}</option>)}</select></div>
    {byYear ? <div className="attendance-split"><AttendanceChart scope={scope} span={span} /><div className="by-year" id="years"><h3>Attendance by year group</h3><AttendanceByGroup by="year" span={span} /></div></div>
      : <AttendanceChart scope={scope} span={span} />}
  </>;
}

/** Attendance rate for one student (guardian overview). */
export function attendanceRateFor(records: AttendanceRecord[], studentId: string) { return rate(records.filter((r) => !!r.marks[studentId]), studentId); }
