"use client";
// Live monitoring and incidents for exams and school tests (never mocks).
import { useEffect, useState } from "react";
import { CircleCheck, Radio } from "lucide-react";
import { clock, CONNECTED_MS, isForStudent, refresh, resolveIncident, timeLeft, type Incident, type IncidentType } from "@/lib/store";
import { LIVE } from "@/lib/dev-flag";
import { Empty, useContent } from "./base";
import { usePlacement } from "./people-tools";

export const INCIDENT_LABEL: Record<IncidentType, string> = { "focus-lost": "Left the test screen", offline: "Went offline", reconnected: "Reconnected", "time-up": "Time ran out (auto-submitted)" };
const today = () => new Date().toISOString().slice(0, 10);

/** Ticks every few seconds so time-left and "in progress" stay current. */
function useTick(ms = 5000) {
  const [, set] = useState(0);
  useEffect(() => { const i = setInterval(() => set((n) => n + 1), ms); return () => clearInterval(i); }, [ms]);
}

/** While a monitor is open in live mode, fetch the latest from the server every few seconds (all devices). */
function useLiveRefresh(ms = 5000) {
  useEffect(() => {
    if (!LIVE) return;
    const i = setInterval(() => { if (document.visibilityState === "visible") void refresh(); }, ms);
    return () => clearInterval(i);
  }, [ms]);
}

function useLive() {
  const { assessments, attempts, incidents, assignments } = useContent();
  const { people } = usePlacement();
  const now = clock();
  const monitored = (a: (typeof assessments)[number]) => (a.kind === "exam" && a.status === "approved") || a.kind === "school-test";
  const exams = assessments.filter((a) => monitored(a) && (a.date === today() || attempts.some((t) => t.assessmentId === a.id && !t.submittedAt)));
  return exams.map((a) => {
    const candidates = people.filter((p) => p.roles.includes("student") && isForStudent(a, p.id, assignments));
    const rows = candidates.map((u) => {
      const t = attempts.find((x) => x.assessmentId === a.id && x.studentId === u.id);
      const left = t && !t.submittedAt ? timeLeft(a, t) : null;
      const status = !t ? "Not started" : t.submittedAt ? "Submitted" : left === 0 ? "Time up" : "In progress";
      const seen = t?.lastSeenAt ?? t?.startedAt;
      const quietFor = t && !t.submittedAt && seen ? now - new Date(seen).getTime() : null;
      const connected = quietFor !== null && quietFor <= CONNECTED_MS;
      return { u, t, left, status, connected, quietFor, auto: !!t?.autoSubmitted, answered: t ? Object.keys(t.answers).length : 0, flags: incidents.filter((i) => i.attemptId === t?.id && i.status === "open").length };
    });
    return { a, rows, inProgress: rows.filter((r) => r.status === "In progress").length, submitted: rows.filter((r) => r.status === "Submitted").length, flags: incidents.filter((i) => i.assessmentId === a.id && i.status === "open").length };
  });
}

export function LiveValue({ of }: { of: "live" | "connected" | "flags" }) {
  useTick();
  const live = useLive();
  const { incidents, user } = useContent();
  if (!user) return <>—</>;
  if (of === "live") return <>{live.filter((x) => x.inProgress > 0).length}</>;
  if (of === "connected") return <>{live.reduce((n, x) => n + x.inProgress, 0)}</>;
  return <>{incidents.filter((i) => i.status === "open").length}</>;
}

const ago = (ms: number) => ms < 60_000 ? `${Math.round(ms / 1000)}s` : `${Math.floor(ms / 60_000)}m`;

export function LiveExams({ compact = false }: { compact?: boolean }) {
  useTick(compact ? 5000 : 1000);
  useLiveRefresh();
  const live = useLive();
  if (!live.length) return <Empty>Nothing scheduled today. Confirmed exams and school tests appear here on their day.</Empty>;
  if (compact) {
    const x = live.find((l) => l.inProgress > 0) ?? live[0];
    return <div className="live-session"><Radio /><span><b>{x.a.title}</b><small>{x.a.yearGroup} · {x.inProgress > 0 ? "live now" : "today"} · {x.inProgress} in progress, {x.submitted}/{x.rows.length} submitted{x.flags ? ` · ${x.flags} flagged` : ""}</small></span></div>;
  }
  return <div className="live-list">{live.map((x) => <article key={x.a.id} className="q-card">
    <div className="q-card-head"><b>{x.a.title}</b><span className={`type-pill ${x.a.kind}`}>{x.a.kind === "exam" ? "Exam" : "School test"}</span><span className={`status-pill ${x.inProgress ? "in-review" : ""}`}>{x.inProgress ? "Live" : "Today"}</span><small>{x.a.subject} · {[x.a.yearGroup, x.a.className].filter(Boolean).join(" · ")} · {x.a.durationMins} min</small></div>
    <div className="mini-stats four"><div><span>Candidates<b>{x.rows.length}</b></span></div><div><span>In progress<b>{x.inProgress}</b></span></div><div><span>Submitted<b>{x.submitted}</b></span></div><div><span>Open incidents<b>{x.flags}</b></span></div></div>
    {x.rows.length ? <div className="role-table-wrap"><table className="role-table">
      <thead><tr><th>Candidate</th><th>Status</th><th>Connection</th><th>Time left</th><th>Answered</th><th>Flags</th></tr></thead>
      <tbody>{x.rows.map((r) => <tr key={r.u.id}><td><b>{r.u.name}</b></td><td><span className={`status-pill ${r.status === "Submitted" ? "approved" : r.status === "In progress" ? "filed" : ""}`}>{r.status}{r.auto ? " (time ran out)" : ""}</span></td>
        <td>{r.quietFor === null ? "—" : r.connected ? <span className="conn ok">Connected</span> : <span className="conn lost">Not seen for {ago(r.quietFor)}</span>}</td>
        <td>{r.left === null ? "—" : `${Math.floor(r.left / 60000)}m ${Math.floor((r.left % 60000) / 1000)}s`}</td><td>{r.t ? `${r.answered}/${x.a.questions.length}` : "—"}</td><td>{r.flags ? <span className="status-pill in-review">{r.flags}</span> : "—"}</td></tr>)}</tbody>
    </table></div> : <Empty>No students are placed in {x.a.yearGroup} yet.</Empty>}
  </article>)}
  <p className="form-note">{LIVE ? "Updates every few seconds from every student’s device. Time left follows the server’s clock, and tests submit themselves when time runs out, even if a student closes the page." : "Shows live progress from this browser’s data (sample mode)."}</p>
  </div>;
}

export function IncidentsTable({ limit, mine = false }: { limit?: number; mine?: boolean }) {
  const { incidents, assessments, role, user } = useContent();
  const canResolve = (i: Incident) => role === "exam-board" || assessments.some((a) => a.id === i.assessmentId && a.kind === "school-test" && a.createdBy === user?.id);
  const list = [...incidents].filter((i) => !mine || assessments.some((a) => a.id === i.assessmentId && a.createdBy === user?.id)).filter((i) => i.type !== "reconnected" || !limit).sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit ?? 1000);
  if (!list.length) return <Empty>No incidents recorded.</Empty>;
  return <div className="role-table-wrap"><table className="role-table">
    <thead><tr><th>Student</th>{!limit && <th>Exam / test</th>}<th>Event</th><th>Time</th><th>Status</th>{!limit && <th></th>}</tr></thead>
    <tbody>{list.map((i) => <tr key={i.id}><td><b>{i.studentName}</b></td>{!limit && <td>{assessments.find((a) => a.id === i.assessmentId)?.title ?? "—"}</td>}<td>{INCIDENT_LABEL[i.type]}</td>
      <td>{new Date(i.at).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit" })}</td>
      <td><span className={`status-pill ${i.status === "resolved" ? "approved" : "in-review"}`}>{i.status === "resolved" ? "Resolved" : "Needs review"}</span>{i.note && <small className="muted"> · {i.note}</small>}</td>
      {!limit && <td>{i.status === "open" && canResolve(i) && <ResolveButton incident={i} />}</td>}</tr>)}</tbody>
  </table></div>;
}

function ResolveButton({ incident }: { incident: Incident }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  if (!open) return <button type="button" className="dev-secondary" onClick={() => setOpen(true)}>Review</button>;
  return <form className="inline-form small" onSubmit={(e) => { e.preventDefault(); resolveIncident(incident.id, note); }}>
    <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (optional), e.g. checked with invigilator" aria-label="Resolution note" />
    <button type="submit" className="approve-btn"><CircleCheck /> Resolve</button>
  </form>;
}
