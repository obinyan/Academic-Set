"use client";
// Reports: on-screen tables with Print and Download (CSV, opens in Excel/Sheets). Official reports only use published results.
import { useRef, useState, type ReactNode } from "react";
import { Download, Printer } from "lucide-react";
import { attemptScore, feesForStudent, gradeFor, ROLE_LABEL, type Assessment, type User } from "@/lib/demo-store";
import { useSelectedYear } from "./session";
import { Empty, useContent } from "./base";
import { usePlacement } from "./people-tools";
import { INCIDENT_LABEL } from "./live-tools";

const same = (a?: string, b?: string) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();
const iso = (d: Date) => d.toISOString().slice(0, 10);
type Cell = string | number;

function toCsv(columns: string[], rows: Cell[][]) {
  const esc = (v: Cell) => { const t = String(v ?? ""); return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  return [columns, ...rows].map((r) => r.map(esc).join(",")).join("\n");
}

function download(filename: string, text: string) {
  const blob = new Blob(["﻿" + text], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const PRINT_CSS = `body{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#171a4a;margin:24px}
.print-head{display:grid;gap:2px;margin-bottom:14px}.print-head b{font-size:18px}.print-head span{font-size:14px}.print-head small{color:#666}
table{width:100%;border-collapse:collapse;font-size:12px}th,td{text-align:left;padding:6px 8px;border-bottom:1px solid #ddd}th{background:#f1f0fb}
tfoot td{font-weight:700;border-top:2px solid #999}.report-bar,button,select,.form-note{display:none}
.rc-head{display:flex;justify-content:space-between;margin-bottom:12px}.rc-head h3{margin:2px 0}.mini-stats{display:flex;gap:18px}.mini-stats span{display:grid}
.platform-empty{padding:12px;color:#666}`;

/** Prints only this report, in its own clean window. */
function usePrint() {
  const ref = useRef<HTMLDivElement>(null);
  const print = () => {
    const el = ref.current; if (!el) return;
    const w = window.open("", "_blank", "width=900,height=700");
    if (!w) { window.print(); return; }
    w.document.write(`<!doctype html><html><head><title>${document.title}</title><style>${PRINT_CSS}</style></head><body>${el.innerHTML}</body></html>`);
    w.document.close();
    w.focus();
    let printed = false;
    const go = () => { if (printed) return; printed = true; try { w.print(); } catch { /* window closed */ } };
    w.onload = go;
    setTimeout(go, 400);
  };
  return { ref, print };
}

function ReportTable({ title, columns, rows, filename, filters, empty, footer }: { title: string; columns: string[]; rows: Cell[][]; filename: string; filters?: ReactNode; empty: string; footer?: Cell[] }) {
  const { ref, print } = usePrint();
  const { institution } = useContent();
  return <div className="report" ref={ref}>
    <div className="report-bar">
      {filters}
      <span className="q-total">{rows.length} rows</span>
      <button type="button" className="dev-secondary" disabled={!rows.length} onClick={print}><Printer /> Print</button>
      <button type="button" className="dev-secondary" disabled={!rows.length} onClick={() => download(filename, toCsv(columns, footer ? [...rows, footer] : rows))}><Download /> Download (CSV)</button>
    </div>
    <div className="print-head" hidden><b>{institution?.name}</b><span>{title}</span><small suppressHydrationWarning>Generated {new Date().toLocaleString()}</small></div>
    {rows.length ? <div className="role-table-wrap"><table className="role-table">
      <thead><tr>{columns.map((c) => <th key={c}>{c}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{j === 0 ? <b>{c}</b> : c}</td>)}</tr>)}</tbody>
      {footer && <tfoot><tr>{footer.map((c, j) => <td key={j}><b>{c}</b></td>)}</tr></tfoot>}
    </table></div> : <Empty>{empty}</Empty>}
  </div>;
}

function DateRange({ from, to, setFrom, setTo }: { from: string; to: string; setFrom: (v: string) => void; setTo: (v: string) => void }) {
  return <span className="date-range"><label>From<input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></label><label>To<input type="date" value={to} min={from} max={iso(new Date())} onChange={(e) => setTo(e.target.value)} /></label></span>;
}

type Scope = "institution" | "year" | "class";

function useScopedStudents(scope: Scope) {
  const { people, placementOf, myClass } = usePlacement();
  const { year } = useSelectedYear();
  return people.filter((p) => p.roles.includes("student")).filter((u) => {
    const pl = placementOf(u.id);
    if (scope === "institution") return true;
    if (scope === "year") return !!pl && same(pl.yearGroup, year ?? "");
    return !!pl && !!myClass && same(pl.yearGroup, myClass.yearGroup) && same(pl.className, myClass.className);
  }).map((u) => ({ u, pl: placementOf(u.id) })).sort((a, b) => (a.pl?.className ?? "").localeCompare(b.pl?.className ?? "") || a.u.name.localeCompare(b.u.name));
}

// ---------- attendance ----------

export function AttendanceReport({ scope }: { scope: Scope }) {
  const { attendance } = useContent();
  const students = useScopedStudents(scope);
  const back = new Date(); back.setDate(back.getDate() - 30);
  const [from, setFrom] = useState(iso(back));
  const [to, setTo] = useState(iso(new Date()));
  const recs = attendance.filter((r) => r.date >= from && r.date <= to);
  const rows = students.map(({ u, pl }) => {
    let p = 0, l = 0, a = 0;
    for (const r of recs) { const m = r.marks[u.id]; if (m === "present") p++; else if (m === "late") l++; else if (m === "absent") a++; }
    const total = p + l + a;
    return [u.name, pl ? `${pl.yearGroup} · ${pl.className}` : "Not placed", total, p, l, a, total ? `${Math.round(((p + l) / total) * 100)}%` : "—"] as Cell[];
  });
  return <ReportTable title={`Attendance report · ${from} to ${to}`} filename={`attendance-${from}-to-${to}.csv`} columns={["Student", "Class", "Days recorded", "Present", "Late", "Absent", "Attendance"]} rows={rows}
    filters={<DateRange from={from} to={to} setFrom={setFrom} setTo={setTo} />} empty="No students in this report." />;
}

// ---------- results ----------

/** Published school-test and exam results, averaged per student per subject. */
function useResultRows(scope: Scope | "exams" | "mine") {
  const { assessments, attempts, user } = useContent();
  const students = useScopedStudents(scope === "exams" || scope === "mine" ? "institution" : scope);
  const counted = (a: Assessment) => a.resultsPublished && a.kind !== "mock" && (scope !== "exams" || a.kind === "exam") && (scope !== "mine" || a.createdBy === user?.id);
  const rows: Cell[][] = [];
  for (const { u, pl } of students) {
    const mine = attempts.filter((t) => t.studentId === u.id && t.submittedAt).map((t) => ({ t, a: assessments.find((x) => x.id === t.assessmentId)! })).filter((x) => x.a && counted(x.a));
    const bySubject = new Map<string, number[]>();
    for (const { t, a } of mine) bySubject.set(a.subject, [...(bySubject.get(a.subject) ?? []), attemptScore(a, t).percent]);
    for (const [subject, list] of bySubject) {
      const avg = Math.round(list.reduce((n, v) => n + v, 0) / list.length);
      rows.push([u.name, pl ? pl.className : "—", subject, list.length, `${avg}%`, gradeFor(avg)]);
    }
  }
  return rows;
}

export function ResultsReport({ scope }: { scope: Scope | "exams" | "mine" }) {
  const rows = useResultRows(scope);
  return <ReportTable title="Results report (published results)" filename="results-report.csv" columns={["Student", "Class", "Subject", "Assessments", "Average", "Grade"]} rows={rows} empty="No published results yet." />;
}

/** One row per assessment: submissions, average, grade spread. */
export function AssessmentSummaryReport({ scope }: { scope: "all" | "exams" | "mine" }) {
  const { assessments, attempts, user } = useContent();
  const list = assessments.filter((a) => a.kind !== "mock" && (scope !== "exams" || a.kind === "exam") && (scope !== "mine" || a.createdBy === user?.id) && (a.kind !== "exam" || a.status === "approved"));
  const rows = list.map((a) => {
    const subs = attempts.filter((t) => t.assessmentId === a.id && t.submittedAt).map((t) => attemptScore(a, t).percent);
    const avg = subs.length ? Math.round(subs.reduce((n, v) => n + v, 0) / subs.length) : null;
    const grades = ["A", "B", "C", "D", "E", "F"].map((g) => subs.filter((p) => gradeFor(p) === g).length);
    return [a.title, a.kind === "exam" ? "Exam" : a.graded ? "School test (graded)" : "School test (non-graded)", a.subject, [a.yearGroup, a.className].filter(Boolean).join(" · "), a.date, subs.length, avg === null ? "—" : `${avg}%`, grades.join(" / "), a.resultsPublished ? "Yes" : "No"] as Cell[];
  });
  return <ReportTable title="Assessment summary" filename="assessment-summary.csv" columns={["Assessment", "Type", "Subject", "Year / class", "Date", "Submitted", "Average", "A / B / C / D / E / F", "Published"]} rows={rows} empty="No school tests or exams yet." />;
}

// ---------- staff, finance, incidents ----------

export function StaffReport() {
  const { people, assignments } = usePlacement();
  const rows = people.filter((p) => !p.roles.includes("student")).map((u) => {
    const as = assignments.filter((a) => a.userId === u.id);
    return [u.name, u.roles.map((r) => ROLE_LABEL[r]).join(" + "), u.email, as.filter((a) => a.kind === "class-teacher").map((a) => a.className).join(", ") || "—", as.filter((a) => a.kind === "subject-teacher").map((a) => `${a.subject} (${a.className})`).join(", ") || "—", u.yearGroups?.join(", ") || "—"] as Cell[];
  });
  return <ReportTable title="Staff report" filename="staff-report.csv" columns={["Name", "Role", "Email", "Class teacher of", "Teaches", "Year access"]} rows={rows} empty="No staff yet." />;
}

export function FinanceReport() {
  const { feeItems, payments, assignments, institution } = useContent();
  const { people, placementOf } = usePlacement();
  const sym = institution?.currency || "₦";
  const m = (n: number) => `${sym}${n.toLocaleString()}`;
  const totals = [0, 0, 0, 0];
  const rows = people.filter((p) => p.roles.includes("student")).map((u) => {
    const billed = feesForStudent(feeItems, assignments, u.id).reduce((t, f) => t + f.amount, 0);
    const mine = payments.filter((p) => p.studentId === u.id);
    const paid = mine.filter((p) => p.status === "verified").reduce((t, p) => t + p.amount, 0);
    const pending = mine.filter((p) => p.status === "pending").reduce((t, p) => t + p.amount, 0);
    const bal = Math.max(0, billed - paid);
    totals[0] += billed; totals[1] += paid; totals[2] += pending; totals[3] += bal;
    return [u.name, placementOf(u.id)?.className ?? "—", m(billed), m(paid), m(pending), m(bal)] as Cell[];
  });
  return <ReportTable title="Finance report (payments recorded in A-set)" filename="finance-report.csv" columns={["Student", "Class", "Billed", "Paid (verified)", "Pending", "Balance"]} rows={rows} footer={["Total", "", m(totals[0]), m(totals[1]), m(totals[2]), m(totals[3])]} empty="No students yet." />;
}

export function IncidentsReport() {
  const { incidents, assessments } = useContent();
  const rows = [...incidents].sort((a, b) => b.at.localeCompare(a.at)).map((i) => [i.studentName, assessments.find((a) => a.id === i.assessmentId)?.title ?? "—", INCIDENT_LABEL[i.type], new Date(i.at).toLocaleString(), i.status === "resolved" ? "Resolved" : "Needs review", i.note ?? "", i.resolvedByName ?? ""] as Cell[]);
  return <ReportTable title="Incidents report" filename="incidents-report.csv" columns={["Student", "Exam / test", "Event", "Time", "Status", "Note", "Resolved by"]} rows={rows} empty="No incidents recorded." />;
}

// ---------- report card ----------

/** A guardian's view of their child's report card. */
export function ChildReportCard({ childId }: { childId: string }) { return <Card studentId={childId} />; }

export function ReportCard({ pick }: { pick: Scope | "self" }) {
  const { user } = useContent();
  const candidates = useScopedStudents(pick === "self" ? "institution" : pick);
  const [sel, setSel] = useState("");
  const studentId = pick === "self" ? user?.id : candidates.some((c) => c.u.id === sel) ? sel : candidates[0]?.u.id;
  return <div className="years-tool">
    {pick !== "self" && (candidates.length ? <select className="select" value={studentId ?? ""} onChange={(e) => setSel(e.target.value)} aria-label="Student">{candidates.map(({ u, pl }) => <option key={u.id} value={u.id}>{u.name}{pl ? ` · ${pl.className}` : ""}</option>)}</select> : <Empty>No students.</Empty>)}
    {studentId && <Card studentId={studentId} />}
  </div>;
}

function Card({ studentId }: { studentId: string }) {
  const { assessments, attempts, attendance, institution } = useContent();
  const { byId, placementOf } = usePlacement();
  const { ref, print } = usePrint();
  const u: User | undefined = byId(studentId);
  if (!u) return null;
  const pl = placementOf(u.id);
  const done = attempts.filter((t) => t.studentId === u.id && t.submittedAt).map((t) => ({ t, a: assessments.find((x) => x.id === t.assessmentId)! })).filter((x) => x.a && x.a.kind !== "mock" && x.a.resultsPublished);
  const subjects = [...new Set(done.map((x) => x.a.subject))].sort();
  let here = 0, total = 0;
  for (const r of attendance) { const m = r.marks[u.id]; if (m) { total++; if (m !== "absent") here++; } }
  const overall = done.length ? Math.round(done.reduce((n, x) => n + attemptScore(x.a, x.t).percent, 0) / done.length) : null;
  return <div className="report report-card" ref={ref}>
    <div className="report-bar"><span className="q-total">Report card</span><button type="button" className="dev-secondary" onClick={print}><Printer /> Print</button></div>
    <div className="rc-head"><div><small>{institution?.name}</small><h3>{u.name}</h3><p>{pl ? `${pl.yearGroup} · ${pl.className}` : "Not placed in a class"}</p></div>
      <div className="mini-stats"><div><span>Overall average<b>{overall === null ? "—" : `${overall}% (${gradeFor(overall)})`}</b></span></div><div><span>Attendance<b>{total ? `${Math.round((here / total) * 100)}%` : "—"}</b></span></div></div></div>
    {subjects.length ? <div className="role-table-wrap"><table className="role-table">
      <thead><tr><th>Subject</th><th>Assessments</th><th>Average</th><th>Grade</th></tr></thead>
      <tbody>{subjects.map((s) => { const list = done.filter((x) => x.a.subject === s).map((x) => attemptScore(x.a, x.t).percent); const avg = Math.round(list.reduce((n, v) => n + v, 0) / list.length);
        return <tr key={s}><td><b>{s}</b></td><td>{done.filter((x) => x.a.subject === s).map((x) => `${x.a.title} (${attemptScore(x.a, x.t).percent}%)`).join(", ")}</td><td>{avg}%</td><td>{gradeFor(avg)}</td></tr>; })}</tbody>
    </table></div> : <Empty>No published results yet.</Empty>}
    <p className="form-note">Includes published school tests and exams only (not practice mocks). Grades: A ≥ 75, B ≥ 60, C ≥ 50, D ≥ 45, E ≥ 40, F below 40.</p>
  </div>;
}
