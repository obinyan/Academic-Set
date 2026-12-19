"use client";
// Taking a test, marking and results.
import { Fragment, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowDown, ArrowLeft, ArrowUp, Check, CircleCheck, Clock, Eye, EyeOff, Plus, Save, Send, Trash2 } from "lucide-react";
import {
  attemptScore, attemptHeartbeat, canEditAssessment, gradeFor, isForStudent, logIncident, timeLeft, markAnswer, newQuestionId, publishResults, ROLE_HOME, saveAnswer, saveQuestions, startAttempt, submitAttempt, totalMarks,
  type AnswerValue, type Assessment, type Attempt, type Question, type QuestionType, type Role,
} from "@/lib/store";
import { useSession } from "./session";
import { Empty, useContent } from "./base";
import { usePlacement } from "./people-tools";

const KIND = { mock: "Mock test", "school-test": "School test", exam: "Exam" } as const;
const TYPE_LABEL: Record<QuestionType, string> = { mcq: "Multiple choice", "true-false": "True / false", short: "Short answer" };
const today = () => new Date().toISOString().slice(0, 10);

/** The workspace page that lists tests for each role (used for "back" links and nav highlighting). */
export const ASSESSMENTS_SLUG: Record<Role, string> = { admin: "assessments", "year-admin": "assessments", "exam-board": "papers", "class-teacher": "assessments", "subject-teacher": "assessments", student: "assessments", guardian: "results" };
export const assessmentHref = (id: string, mode: "questions" | "take" | "marking" | "result") => `/platform/assessment?id=${id}&mode=${mode}`;

// ---------- the /platform/assessment screen ----------

export function AssessmentScreen() {
  const params = useSearchParams();
  const { assessments, user, role, ready } = useContent();
  const a = assessments.find((x) => x.id === params.get("id"));
  const mode = params.get("mode");
  if (!ready) return null;
  if (!user || !role) return <Empty>Sign in to open this test. (In development, use “Open as” on the /dev page.)</Empty>;
  if (!a) return <Empty>This test doesn’t exist or was deleted.</Empty>;
  const back = role ? `/platform/${role}/${ASSESSMENTS_SLUG[role]}` : "/platform/sign-in";
  const editor = canEditAssessment(user, role, a);

  return <div className="assess-screen">
    <a className="access-back" href={back}><ArrowLeft /> Back to assessments</a>
    <header className="assess-head">
      <div><span className={`type-pill ${a.kind}`}>{KIND[a.kind]}{a.kind === "school-test" ? (a.graded ? " · graded" : " · non-graded") : ""}</span><h2>{a.title}</h2><p>{a.subject} · {[a.yearGroup, a.className].filter(Boolean).join(" · ")} · {a.durationMins} min · {a.questions.length} questions · {totalMarks(a)} marks</p></div>
      {editor && <nav className="assess-tabs">
        <a className={mode === "questions" ? "active" : ""} href={assessmentHref(a.id, "questions")}>Questions</a>
        <a className={mode === "marking" ? "active" : ""} href={assessmentHref(a.id, "marking")}>Marking & results</a>
      </nav>}
    </header>
    {mode === "questions" && (editor ? <QuestionEditor a={a} /> : <Empty>Only the person who set this test can edit its questions.</Empty>)}
    {mode === "marking" && (editor ? <MarkingBoard a={a} /> : <Empty>Only the person who set this test can mark it.</Empty>)}
    {(mode === "take" || mode === "result") && (role === "student" ? <TestPlayer a={a} /> : <Empty>Only students take tests.</Empty>)}
    {!mode && <Empty>Choose what to open from the assessments list.</Empty>}
  </div>;
}

// ---------- question builder ----------

function blank(type: QuestionType): Question {
  return { id: newQuestionId(), type, prompt: "", marks: type === "short" ? 3 : 1, options: type === "mcq" ? ["", ""] : undefined, answer: type === "true-false" ? true : type === "mcq" ? undefined : "" };
}

export function QuestionEditor({ a }: { a: Assessment }) {
  const { attempts } = useContent();
  const locked = attempts.some((t) => t.assessmentId === a.id && t.submittedAt);
  const [qs, setQs] = useState<Question[]>(a.questions);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const update = (i: number, patch: Partial<Question>) => { setQs(qs.map((q, j) => (j === i ? { ...q, ...patch } : q))); setMsg(null); };
  const move = (i: number, d: number) => { const n = [...qs]; const [q] = n.splice(i, 1); n.splice(i + d, 0, q); setQs(n); };

  function save() {
    const problem = qs.findIndex((q) => !q.prompt.trim() || q.marks <= 0 || (q.type === "mcq" && ((q.options ?? []).filter((o) => o.trim()).length < 2 || typeof q.answer !== "number" || !(q.options ?? [])[q.answer as number]?.trim())));
    if (problem >= 0) return setMsg({ ok: false, text: `Question ${problem + 1} is incomplete: it needs a question, marks, and (for multiple choice) at least two options with the correct one ticked.` });
    const r = saveQuestions(a.id, qs.map((q) => q.type === "mcq" ? { ...q, options: q.options!.map((o) => o.trim()) } : q));
    setMsg(r.ok ? { ok: true, text: "Questions saved." } : { ok: false, text: r.error });
  }

  if (locked) return <><Empty>Students have already submitted this test, so its questions are locked.</Empty><QuestionPreview a={a} /></>;
  return <div className="q-editor">
    {qs.map((q, i) => <article key={q.id} className="q-card">
      <div className="q-card-head">
        <b>Question {i + 1}</b><span className="type-pill">{TYPE_LABEL[q.type]}</span>
        <label className="q-marks">Marks<input type="number" min={1} max={100} value={q.marks} onChange={(e) => update(i, { marks: Number(e.target.value) })} /></label>
        <button type="button" className="icon-btn" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up"><ArrowUp /></button>
        <button type="button" className="icon-btn" disabled={i === qs.length - 1} onClick={() => move(i, 1)} aria-label="Move down"><ArrowDown /></button>
        <button type="button" className="icon-btn" onClick={() => setQs(qs.filter((_, j) => j !== i))} aria-label={`Delete question ${i + 1}`}><Trash2 /></button>
      </div>
      <textarea className="q-prompt" placeholder="Type the question" value={q.prompt} onChange={(e) => update(i, { prompt: e.target.value })} rows={2} />
      {q.type === "mcq" && <div className="q-options">
        {(q.options ?? []).map((o, k) => <div key={k} className="q-option">
          <input type="radio" name={`correct-${q.id}`} checked={q.answer === k} onChange={() => update(i, { answer: k })} aria-label={`Option ${k + 1} is correct`} />
          <input className="q-option-text" value={o} placeholder={`Option ${k + 1}`} onChange={(e) => update(i, { options: q.options!.map((x, j) => (j === k ? e.target.value : x)) })} />
          <button type="button" className="icon-btn" disabled={(q.options ?? []).length <= 2} onClick={() => update(i, { options: q.options!.filter((_, j) => j !== k), answer: q.answer === k ? undefined : typeof q.answer === "number" && q.answer > k ? q.answer - 1 : q.answer })} aria-label="Remove option"><Trash2 /></button>
        </div>)}
        <button type="button" className="dev-secondary" onClick={() => update(i, { options: [...(q.options ?? []), ""] })}><Plus /> Add option</button>
        <small className="form-note">Tick the correct answer.</small>
      </div>}
      {q.type === "true-false" && <div className="access-segment small q-tf">
        {[true, false].map((v) => <button type="button" key={String(v)} className={q.answer === v ? "active" : ""} onClick={() => update(i, { answer: v })}>Correct answer: {v ? "True" : "False"}</button>)}
      </div>}
      {q.type === "short" && <label className="q-model">Model answer (only markers see this)<input value={String(q.answer ?? "")} onChange={(e) => update(i, { answer: e.target.value })} placeholder="What a good answer includes" /></label>}
    </article>)}
    {!qs.length && <Empty>No questions yet. Add your first question below.</Empty>}
    <div className="q-add">
      {(["mcq", "true-false", "short"] as QuestionType[]).map((t) => <button key={t} type="button" className="dev-secondary" onClick={() => setQs([...qs, blank(t)])}><Plus /> {TYPE_LABEL[t]}</button>)}
      <span className="q-total">{qs.length} questions · {qs.reduce((t, q) => t + (q.marks || 0), 0)} marks</span>
      <button type="button" className="role-primary-action as-button" onClick={save}><Save /> Save questions</button>
    </div>
    {msg && <p className={`auth-status ${msg.ok ? "ok" : ""}`}>{msg.text}</p>}
    <p className="form-note">Multiple choice and true/false questions are marked automatically. Short answers are marked by you in “Marking & results”.</p>
  </div>;
}

function QuestionPreview({ a }: { a: Assessment }) {
  return <ol className="q-preview">{a.questions.map((q) => <li key={q.id}><b>{q.prompt}</b><small>{TYPE_LABEL[q.type]} · {q.marks} marks</small></li>)}</ol>;
}

// ---------- taking a test ----------

/** Time left, by the server's clock in live mode (a device with the wrong time can't gain minutes). */
function useCountdown(a: Assessment, t: Attempt | undefined) {
  const [, setTick] = useState(0);
  useEffect(() => { if (!t || t.submittedAt) return; const i = setInterval(() => setTick((n) => n + 1), 1000); return () => clearInterval(i); }, [t]);
  if (!t) return null;
  return timeLeft(a, t);
}

export function TestPlayer({ a }: { a: Assessment }) {
  const { attempts, assignments, user } = useContent();
  const t = attempts.find((x) => x.assessmentId === a.id && x.studentId === user?.id);
  const left = useCountdown(a, t);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);

  useEffect(() => { if (t && !t.submittedAt && left === 0) submitAttempt(t.id, "time-up"); }, [t, left]);

  // Exams and school tests are monitored (mocks are not): leaving the screen or losing the connection is logged.
  const live = !!t && !t.submittedAt && a.kind !== "mock";
  const attemptId = t?.id;
  useEffect(() => {
    if (!live || !attemptId) return;
    let last = 0;
    const away = () => { if (Date.now() - last > 3000) { last = Date.now(); logIncident(attemptId, "focus-lost"); } };
    const onVis = () => { if (document.visibilityState === "hidden") away(); };
    const off = () => logIncident(attemptId, "offline");
    const on = () => logIncident(attemptId, "reconnected");
    // Check in every 15 seconds so the exam board can see this student is still connected.
    const beat = window.setInterval(() => { if (navigator.onLine) attemptHeartbeat(attemptId); }, 15_000);
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("blur", away);
    window.addEventListener("offline", off);
    window.addEventListener("online", on);
    return () => { window.clearInterval(beat); document.removeEventListener("visibilitychange", onVis); window.removeEventListener("blur", away); window.removeEventListener("offline", off); window.removeEventListener("online", on); };
  }, [live, attemptId]);

  if (!user) return null;
  if (!isForStudent(a, user.id, assignments)) return <Empty>This test isn’t set for your class.</Empty>;
  if (t?.submittedAt) return <ResultView a={a} t={t} />;

  if (!t) {
    const opensLater = a.date > today();
    return <div className="test-start student-panel">
      <h3>Before you start</h3>
      <ul className="check-list"><li><Clock /> You have {a.durationMins} minutes once you start. The timer keeps running if you leave the page.</li><li><Check /> {a.questions.length} questions, {totalMarks(a)} marks. Answers save as you go.</li><li><Send /> The test submits automatically when time runs out.</li>{a.kind !== "mock" && <li><Check /> This {a.kind === "exam" ? "exam" : "test"} is monitored: leaving the page or going offline is recorded.</li>}</ul>
      {opensLater ? <p className="auth-status">This test opens on {a.date}.</p> : !a.questions.length ? <p className="auth-status">This test doesn’t have any questions yet.</p>
        : <button type="button" className="role-primary-action wide" onClick={() => { const r = startAttempt(a.id); if (!r.ok) setError(r.error); }}>Start test</button>}
      {error && <p className="auth-status">{error}</p>}
    </div>;
  }

  const answered = a.questions.filter((q) => t.answers[q.id] !== undefined && t.answers[q.id] !== "").length;
  const mm = Math.floor((left ?? 0) / 60000), ss = Math.floor(((left ?? 0) % 60000) / 1000);
  return <div className="test-player">
    {a.kind !== "mock" && <p className="exam-warning">This {a.kind === "exam" ? "exam" : "test"} is monitored. Leaving this page or losing your connection is recorded{a.kind === "exam" ? " for the exam board" : " for your teacher and the exam board"}.</p>}
    <div className={`test-timer ${left !== null && left < 60_000 ? "low" : ""}`}><Clock /> {String(mm).padStart(2, "0")}:{String(ss).padStart(2, "0")} left<span>{answered}/{a.questions.length} answered</span></div>
    {a.questions.map((q, i) => <article key={q.id} className="q-card take">
      <div className="q-card-head"><b>Question {i + 1}</b><small>{q.marks} {q.marks === 1 ? "mark" : "marks"}</small></div>
      <p className="q-text">{q.prompt}</p>
      {q.type === "mcq" && <div className="q-choices">{(q.options ?? []).map((o, k) => <label key={k} className={t.answers[q.id] === k ? "chosen" : ""}><input type="radio" name={q.id} checked={t.answers[q.id] === k} onChange={() => saveAnswer(t.id, q.id, k)} />{o}</label>)}</div>}
      {q.type === "true-false" && <div className="q-choices two">{[true, false].map((v) => <label key={String(v)} className={t.answers[q.id] === v ? "chosen" : ""}><input type="radio" name={q.id} checked={t.answers[q.id] === v} onChange={() => saveAnswer(t.id, q.id, v)} />{v ? "True" : "False"}</label>)}</div>}
      {q.type === "short" && <textarea className="q-prompt" rows={3} placeholder="Type your answer" defaultValue={String(t.answers[q.id] ?? "")} onBlur={(e) => saveAnswer(t.id, q.id, e.target.value)} onChange={(e) => saveAnswer(t.id, q.id, e.target.value)} />}
    </article>)}
    <div className="test-submit">
      {!confirming ? <button type="button" className="role-primary-action wide" onClick={() => setConfirming(true)}><Send /> Submit test</button>
        : <div className="switch-confirm"><small>{answered < a.questions.length ? `You’ve answered ${answered} of ${a.questions.length} questions. ` : ""}You can’t change your answers after submitting.</small><div><button type="button" className="switch-yes" onClick={() => submitAttempt(t.id)}>Submit now</button><button type="button" onClick={() => setConfirming(false)}>Keep working</button></div></div>}
    </div>
  </div>;
}

function answerText(q: Question, v: AnswerValue | undefined) {
  if (v === undefined || v === "") return "No answer";
  if (q.type === "mcq") return q.options?.[v as number] ?? "—";
  if (q.type === "true-false") return v ? "True" : "False";
  return String(v);
}

function ResultView({ a, t }: { a: Assessment; t: Attempt }) {
  if (!a.resultsPublished) return <div className="student-panel test-done"><CircleCheck /><h3>Submitted</h3><p>{t.autoSubmitted ? "Time ran out, so your test was submitted automatically with the answers saved in time. " : ""}Your answers were submitted on {new Date(t.submittedAt!).toLocaleString()}. You’ll see your result here once it’s published{a.kind === "exam" ? " by the exam board" : " by your teacher"}.</p></div>;
  const s = attemptScore(a, t);
  return <div className="result-view">
    <div className="result-score student-panel"><b>{s.got}/{s.total}</b><span>{s.percent}% · Grade {gradeFor(s.percent)}</span>{s.unmarked > 0 && <small>{s.unmarked} short {s.unmarked === 1 ? "answer is" : "answers are"} still being marked.</small>}</div>
    {a.questions.map((q, i) => <article key={q.id} className="q-card take">
      <div className="q-card-head"><b>Question {i + 1}</b><small>{t.scores[q.id] ?? "—"}/{q.marks}</small></div>
      <p className="q-text">{q.prompt}</p>
      <p className="q-answer"><span>Your answer:</span> {answerText(q, t.answers[q.id])}</p>
      {q.type !== "short" && <p className="q-answer correct"><span>Correct answer:</span> {answerText(q, q.answer)}</p>}
    </article>)}
  </div>;
}

// ---------- marking & publishing ----------

export function MarkingBoard({ a }: { a: Assessment }) {
  const { attempts, assignments } = useContent();
  const { people } = usePlacement();
  const [open, setOpen] = useState<string | null>(null);
  const subs = attempts.filter((t) => t.assessmentId === a.id && t.submittedAt);
  const expected = a.kind === "mock" && a.creatorRole === "student" ? [] : people.filter((p) => p.roles.includes("student") && isForStudent(a, p.id, assignments));
  const scored = subs.map((t) => ({ t, s: attemptScore(a, t) }));
  const unmarked = scored.reduce((n, x) => n + x.s.unmarked, 0);
  const avg = scored.length ? Math.round(scored.reduce((n, x) => n + x.s.percent, 0) / scored.length) : null;
  const missing = expected.filter((p) => !subs.some((t) => t.studentId === p.id));

  return <div className="marking">
    <div className="role-metrics-grid four">
      <div className="student-panel role-metric"><div><p>Submitted</p><strong>{subs.length}{expected.length ? `/${expected.length}` : ""}</strong></div></div>
      <div className="student-panel role-metric"><div><p>Answers to mark</p><strong>{unmarked}</strong></div></div>
      <div className="student-panel role-metric"><div><p>Average</p><strong>{avg === null ? "—" : `${avg}%`}</strong></div></div>
      <div className="student-panel role-metric"><div><p>Results</p><strong className="small">{a.resultsPublished ? "Published" : "Not published"}</strong></div></div>
    </div>
    <div className="publish-bar">
      <p>{a.resultsPublished ? `Published ${a.publishedByName ? `by ${a.publishedByName} ` : ""}on ${new Date(a.publishedAt!).toLocaleString()}. Students can see their marks.` : a.kind === "exam" ? "Exam results are published by the exam board. Students see nothing until you publish." : "Students see their marks only after you publish."}{!a.resultsPublished && unmarked > 0 ? ` ${unmarked} short ${unmarked === 1 ? "answer still needs" : "answers still need"} marking.` : ""}</p>
      <button type="button" className={a.resultsPublished ? "dev-secondary" : "role-primary-action as-button"} onClick={() => publishResults(a.id, !a.resultsPublished)} disabled={!subs.length}>{a.resultsPublished ? <><EyeOff /> Unpublish</> : <><Eye /> Publish results</>}</button>
    </div>
    {subs.length ? <div className="role-table-wrap"><table className="role-table">
      <thead><tr><th>Student</th><th>Submitted</th><th>Score</th><th>Grade</th><th>To mark</th><th></th></tr></thead>
      <tbody>{scored.map(({ t, s }) => <Fragment key={t.id}>
        <tr><td><b>{t.studentName}</b></td><td>{new Date(t.submittedAt!).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</td><td>{s.got}/{s.total} ({s.percent}%)</td><td>{gradeFor(s.percent)}</td><td>{s.unmarked || "—"}</td>
          <td><button type="button" className="dev-secondary" onClick={() => setOpen(open === t.id ? null : t.id)}>{open === t.id ? "Close" : s.unmarked ? "Mark" : "View"}</button></td></tr>
        {open === t.id && <tr className="mark-row"><td colSpan={6}><AttemptMarker a={a} t={t} /></td></tr>}
      </Fragment>)}</tbody>
    </table></div> : <Empty>No submissions yet.</Empty>}
    {missing.length > 0 && <p className="form-note">Not submitted yet: {missing.map((p) => p.name).join(", ")}.</p>}
  </div>;
}

function AttemptMarker({ a, t }: { a: Assessment; t: Attempt }) {
  return <div className="attempt-marker">{a.questions.map((q, i) => <div key={q.id} className="mark-q">
    <b>Q{i + 1}. {q.prompt}</b>
    <p className="q-answer"><span>Answer:</span> {answerText(q, t.answers[q.id])}</p>
    {q.type === "short" ? <>
      {q.answer ? <p className="q-answer correct"><span>Model answer:</span> {String(q.answer)}</p> : null}
      <label className="q-marks">Score<input type="number" min={0} max={q.marks} defaultValue={t.scores[q.id] ?? ""} placeholder="—" onChange={(e) => { if (e.target.value !== "") markAnswer(t.id, q.id, Number(e.target.value)); }} />/ {q.marks}</label>
    </> : <p className="q-answer">{t.scores[q.id] ?? 0}/{q.marks} · marked automatically</p>}
  </div>)}</div>;
}

// ---------- results lists ----------

/** A student's submitted tests with marks once published. */
export function MyResults({ childId }: { childId?: string } = {}) {
  const { assessments, attempts, user } = useContent();
  const sid = childId ?? user?.id;
  // Guardians only see published school tests and exams — never the student's private mocks.
  const rows = useMemo(() => attempts.filter((t) => t.studentId === sid && t.submittedAt).map((t) => ({ t, a: assessments.find((x) => x.id === t.assessmentId) })).filter((x): x is { t: Attempt; a: Assessment } => !!x.a && (!childId || (x.a.kind !== "mock" && !!x.a.resultsPublished))), [attempts, assessments, sid, childId]);
  if (!rows.length) return <Empty>{childId ? "No published results yet." : "No results yet. Your results appear here after you take a test."}</Empty>;
  return <div className="role-table-wrap"><table className="role-table">
    <thead><tr><th>Assessment</th><th>Type</th><th>Subject</th><th>Score</th><th>Grade</th><th></th></tr></thead>
    <tbody>{rows.map(({ a, t }) => { const s = attemptScore(a, t); return <tr key={t.id}>
      <td><b>{a.title}</b></td><td><span className={`type-pill ${a.kind}`}>{KIND[a.kind]}</span></td><td>{a.subject}</td>
      <td>{a.resultsPublished ? `${s.got}/${s.total} (${s.percent}%)` : <span className="status-pill">Awaiting results</span>}</td><td>{a.resultsPublished ? gradeFor(s.percent) : "—"}</td>
      <td>{!childId && <a className="dev-secondary" href={assessmentHref(a.id, "result")}>View</a>}</td></tr>; })}</tbody>
  </table></div>;
}

/** Results summary per test for teachers, exam board and admins. */
export function ResultsSummary({ scope }: { scope: "mine" | "exams" | "all" }) {
  const { assessments, attempts, user, role } = useContent();
  const list = assessments.filter((a) => a.kind !== "mock" || a.createdBy === user?.id).filter((a) => scope === "mine" ? a.createdBy === user?.id : scope === "exams" ? a.kind === "exam" && a.status === "approved" : a.kind !== "mock");
  if (!list.length) return <Empty>No tests yet.</Empty>;
  return <div className="role-table-wrap"><table className="role-table">
    <thead><tr><th>Assessment</th><th>Type</th><th>Year / class</th><th>Submitted</th><th>Average</th><th>Results</th><th></th></tr></thead>
    <tbody>{list.map((a) => {
      const subs = attempts.filter((t) => t.assessmentId === a.id && t.submittedAt);
      const avg = subs.length ? Math.round(subs.reduce((n, t) => n + attemptScore(a, t).percent, 0) / subs.length) : null;
      const editable = !!user && canEditAssessment(user, role, a);
      return <tr key={a.id}><td><b>{a.title}</b></td><td><span className={`type-pill ${a.kind}`}>{KIND[a.kind]}</span></td><td>{[a.yearGroup, a.className].filter(Boolean).join(" · ")}</td><td>{subs.length}</td><td>{avg === null ? "—" : `${avg}%`}</td>
        <td><span className={`status-pill ${a.resultsPublished ? "approved" : ""}`}>{a.resultsPublished ? "Published" : "Not published"}</span></td>
        <td>{editable && <a className="dev-secondary" href={assessmentHref(a.id, "marking")}>Mark & publish</a>}</td></tr>;
    })}</tbody>
  </table></div>;
}

export function homeFor(role: Role | null) { return role ? ROLE_HOME[role] : "/platform/sign-in"; }

/** Tests you set that have submissions waiting, with how many short answers still need marking. */
export function MarkingQueue() {
  const { assessments, attempts, user, role } = useContent();
  const rows = assessments.filter((a) => !!user && canEditAssessment(user, role, a)).map((a) => {
    const subs = attempts.filter((t) => t.assessmentId === a.id && t.submittedAt);
    return { a, subs: subs.length, unmarked: subs.reduce((n, t) => n + attemptScore(a, t).unmarked, 0) };
  }).filter((r) => r.subs > 0 && (r.unmarked > 0 || !r.a.resultsPublished));
  if (!rows.length) return <Empty>No submissions to mark.</Empty>;
  return <ul className="plain-list">{rows.map(({ a, subs, unmarked }) => <li key={a.id}><b>{a.title}</b><span>{subs} submitted · {unmarked ? `${unmarked} to mark` : "ready to publish"}</span><a className="dev-secondary" href={assessmentHref(a.id, "marking")}>Open</a></li>)}</ul>;
}

export function ToMarkCount() {
  const { assessments, attempts, user, role } = useContent();
  if (!user) return <>—</>;
  const n = assessments.filter((a) => canEditAssessment(user, role, a)).reduce((sum, a) => sum + attempts.filter((t) => t.assessmentId === a.id && t.submittedAt).reduce((k, t) => k + attemptScore(a, t).unmarked, 0), 0);
  return <>{n}</>;
}
