"use client";
// Classwork & assignments: teachers set work for their classes, students submit, teachers mark and return.
import { Fragment, useState, type FormEvent } from "react";
import { CircleCheck, ExternalLink, Plus, Send, Trash2 } from "lucide-react";
import { createTask, deleteTask, returnWork, submitWork, type AssignmentTask, type Submission } from "@/lib/demo-store";
import { Empty, Modal, useContent } from "./base";
import { usePlacement } from "./people-tools";

const same = (a?: string, b?: string) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();
const fmt = (d: string) => new Date(d + "T00:00:00").toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
const today = () => new Date().toISOString().slice(0, 10);

// ---------- teacher ----------

/** Classes (and subjects) this teacher can set work for. */
function useTargets() {
  const { myClass, myTeaching } = usePlacement();
  const list = myTeaching.map((a) => ({ year: a.yearGroup, cls: a.className, subject: a.subject ?? "" }));
  if (myClass && !list.some((t) => same(t.cls, myClass.className) && same(t.year, myClass.yearGroup))) list.push({ year: myClass.yearGroup, cls: myClass.className, subject: "" });
  return list;
}

export function NewTaskButton() {
  const targets = useTargets();
  const [open, setOpen] = useState(false);
  if (!targets.length) return null;
  return <>
    <button type="button" className="role-primary-action as-button" onClick={() => setOpen(true)}><Plus /> Set classwork</button>
    {open && <Modal title="Set classwork" onClose={() => setOpen(false)}><TaskForm onDone={() => setOpen(false)} /></Modal>}
  </>;
}

function TaskForm({ onDone }: { onDone: () => void }) {
  const targets = useTargets();
  const { subjects } = useContent();
  const [target, setTarget] = useState(0);
  const [error, setError] = useState("");
  const t = targets[target];
  const due = new Date(); due.setDate(due.getDate() + 7);
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!e.currentTarget.reportValidity()) return;
    const d = new FormData(e.currentTarget);
    const r = createTask({ title: String(d.get("title")), instructions: String(d.get("instructions")), subject: String(d.get("subject")), yearGroup: t.year, className: t.cls, dueDate: String(d.get("due")), maxMarks: Number(d.get("marks")) });
    if (!r.ok) return setError(r.error);
    onDone();
  }
  return <form className="admin-form modal-form" onSubmit={submit}>
    <label>Class<select className="select" value={target} onChange={(e) => setTarget(Number(e.target.value))}>{targets.map((x, i) => <option key={i} value={i}>{x.cls} · {x.year}{x.subject ? ` · ${x.subject}` : " (your class)"}</option>)}</select></label>
    <label>Title<input name="title" placeholder="e.g. Linear equations worksheet" required /></label>
    <label>Instructions<textarea name="instructions" className="q-prompt" rows={4} placeholder="What students need to do" required /></label>
    <div className="form-row">
      <label>Subject<input key={target} name="subject" list="cw-subjects" defaultValue={t?.subject} readOnly={!!t?.subject} required /></label>
      <label>Due date<input name="due" type="date" defaultValue={due.toISOString().slice(0, 10)} min={today()} required /></label>
    </div>
    <label>Marks out of<input name="marks" type="number" min={1} max={100} defaultValue={10} required /></label>
    <datalist id="cw-subjects">{subjects.map((s) => <option key={s.id} value={s.name} />)}</datalist>
    <button type="submit" className="role-primary-action">Set classwork</button>
    {error && <p className="auth-status">{error}</p>}
  </form>;
}

export function TeacherTasks() {
  const { tasks, submissions, user } = useContent();
  const { studentsIn } = usePlacement();
  const [open, setOpen] = useState<string | null>(null);
  const mine = tasks.filter((t) => t.createdBy === user?.id).sort((a, b) => b.dueDate.localeCompare(a.dueDate));
  if (!mine.length) return <Empty>No classwork set yet.</Empty>;
  return <div className="role-table-wrap"><table className="role-table">
    <thead><tr><th>Title</th><th>Class</th><th>Subject</th><th>Due</th><th>Submitted</th><th>To mark</th><th></th></tr></thead>
    <tbody>{mine.map((t) => {
      const subs = submissions.filter((s) => s.taskId === t.id);
      const total = studentsIn(t.yearGroup, t.className).length;
      return <Fragment key={t.id}>
        <tr><td><b>{t.title}</b></td><td>{t.className}</td><td>{t.subject}</td><td>{fmt(t.dueDate)}{t.dueDate < today() && <span className="status-pill"> closed</span>}</td><td>{subs.length}/{total}</td><td>{subs.filter((s) => !s.returnedAt).length || "—"}</td>
          <td><span className="row-actions"><button type="button" className="dev-secondary" onClick={() => setOpen(open === t.id ? null : t.id)}>{open === t.id ? "Close" : "Open"}</button><button type="button" className="icon-btn" aria-label={`Delete ${t.title}`} onClick={() => deleteTask(t.id)}><Trash2 /></button></span></td></tr>
        {open === t.id && <tr className="mark-row"><td colSpan={7}><TaskSubmissions task={t} subs={subs} /></td></tr>}
      </Fragment>;
    })}</tbody>
  </table></div>;
}

function TaskSubmissions({ task, subs }: { task: AssignmentTask; subs: Submission[] }) {
  const { studentsIn } = usePlacement();
  const missing = studentsIn(task.yearGroup, task.className).filter(({ u }) => !subs.some((s) => s.studentId === u.id));
  return <div className="attempt-marker">
    <p className="muted-text">{task.instructions}</p>
    {subs.length ? subs.map((s) => <ReturnForm key={s.id} task={task} sub={s} />) : <Empty>No submissions yet.</Empty>}
    {missing.length > 0 && <p className="form-note">Not submitted: {missing.map(({ u }) => u.name).join(", ")}.</p>}
  </div>;
}

function ReturnForm({ task, sub }: { task: AssignmentTask; sub: Submission }) {
  const [mark, setMark] = useState(sub.mark !== undefined ? String(sub.mark) : "");
  const [feedback, setFeedback] = useState(sub.feedback ?? "");
  return <div className="mark-q">
    <b>{sub.studentName} {sub.late && <span className="status-pill in-review">Late</span>} {sub.returnedAt && <span className="status-pill approved">Returned</span>}</b>
    <small className="muted">Submitted {new Date(sub.submittedAt).toLocaleString()}</small>
    {sub.text && <p className="q-answer">{sub.text}</p>}
    {sub.link && <a className="q-answer" href={sub.link} target="_blank" rel="noreferrer"><ExternalLink /> {sub.link}</a>}
    <div className="inline-form small">
      <label className="q-marks">Mark<input type="number" min={0} max={task.maxMarks} value={mark} onChange={(e) => setMark(e.target.value)} />/ {task.maxMarks}</label>
      <input value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Feedback for the student (optional)" aria-label="Feedback" />
      <button type="button" className="dev-secondary" disabled={mark === ""} onClick={() => returnWork(sub.id, Number(mark), feedback)}><CircleCheck /> {sub.returnedAt ? "Update" : "Return to student"}</button>
    </div>
  </div>;
}

export function WorkToReturnCount() {
  const { tasks, submissions, user } = useContent();
  if (!user) return <>—</>;
  const mine = new Set(tasks.filter((t) => t.createdBy === user.id).map((t) => t.id));
  return <>{submissions.filter((s) => mine.has(s.taskId) && !s.returnedAt).length}</>;
}

// ---------- student ----------

export function MyAssignments({ compact = false }: { compact?: boolean }) {
  const { tasks, submissions, user } = useContent();
  const { myPlacement } = usePlacement();
  const [open, setOpen] = useState<string | null>(null);
  if (!myPlacement) return <Empty>You haven’t been placed in a class yet.</Empty>;
  const list = tasks.filter((t) => same(t.yearGroup, myPlacement.yearGroup) && same(t.className, myPlacement.className)).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const mine = (t: AssignmentTask) => submissions.find((s) => s.taskId === t.id && s.studentId === user?.id);
  if (!list.length) return <Empty>No assignments available.</Empty>;
  if (compact) {
    const pending = list.filter((t) => !mine(t)).slice(0, 3);
    if (!pending.length) return <Empty>You’re all caught up.</Empty>;
    return <ul className="date-list">{pending.map((t) => <li key={t.id}><span className="date-chip"><small>Due</small><b>{new Date(t.dueDate + "T00:00:00").toLocaleDateString(undefined, { day: "numeric", month: "short" })}</b></span><span><b>{t.title}</b><small>{t.subject} · {t.createdByName}</small></span></li>)}</ul>;
  }
  return <div className="task-list">{list.map((t) => {
    const s = mine(t);
    const status = s?.returnedAt ? <span className="status-pill approved">Marked {s.mark}/{t.maxMarks}</span> : s ? <span className="status-pill filed">Submitted{s.late ? " late" : ""}</span> : t.dueDate < today() ? <span className="status-pill in-review">Overdue</span> : <span className="status-pill">To do</span>;
    return <article key={t.id} className="q-card">
      <div className="q-card-head"><b>{t.title}</b>{status}<small>Due {fmt(t.dueDate)}</small></div>
      <small className="muted">{t.subject} · {t.createdByName} · out of {t.maxMarks}</small>
      {open === t.id ? <StudentSubmit task={t} sub={s} onDone={() => setOpen(null)} /> : <button type="button" className="dev-secondary" style={{ justifySelf: "start" }} onClick={() => setOpen(t.id)}>{s ? "View" : "Open & submit"}</button>}
    </article>;
  })}</div>;
}

function StudentSubmit({ task, sub, onDone }: { task: AssignmentTask; sub?: Submission; onDone: () => void }) {
  const [text, setText] = useState(sub?.text ?? "");
  const [link, setLink] = useState(sub?.link ?? "");
  const [error, setError] = useState("");
  return <div className="attempt-marker">
    <p className="q-text">{task.instructions}</p>
    {sub?.returnedAt ? <>
      <p className="q-answer"><span>Your answer:</span> {sub.text || "—"}</p>
      <p className="q-answer correct"><span>Mark:</span> {sub.mark}/{task.maxMarks}{sub.feedback ? ` · ${sub.feedback}` : ""}</p>
      <button type="button" className="dev-secondary" onClick={onDone}>Close</button>
    </> : <>
      {task.dueDate < today() && <p className="auth-status">The due date has passed. You can still submit, but it will be marked late.</p>}
      <textarea className="q-prompt" rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write your answer" />
      <input className="q-option-text" value={link} onChange={(e) => setLink(e.target.value)} placeholder="Link to your work (optional), e.g. a shared document" />
      <p className="form-note">File uploads arrive with the backend. For now, paste a link to your work if needed.</p>
      <div className="q-add"><button type="button" className="dev-secondary" onClick={onDone}>Cancel</button><button type="button" className="role-primary-action as-button" onClick={() => { const r = submitWork(task.id, text, link); if (!r.ok) setError(r.error); else onDone(); }}><Send /> {sub ? "Resubmit" : "Submit"}</button></div>
      {error && <p className="auth-status">{error}</p>}
    </>}
  </div>;
}

export function DueWorkCount() {
  const { tasks, submissions, user } = useContent();
  const { myPlacement } = usePlacement();
  if (!user || !myPlacement) return <>—</>;
  return <>{tasks.filter((t) => same(t.yearGroup, myPlacement.yearGroup) && same(t.className, myPlacement.className) && !submissions.some((s) => s.taskId === t.id && s.studentId === user.id)).length}</>;
}
