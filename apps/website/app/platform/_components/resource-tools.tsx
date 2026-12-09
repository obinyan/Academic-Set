"use client";
// Resources teachers share with classes, and students' private study notes.
import { useState, type FormEvent } from "react";
import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { deleteNote, deleteResource, saveNote, shareResource, type Resource, type StudyNote } from "@/lib/demo-store";
import { Empty, Modal, useContent } from "./base";
import { usePlacement } from "./people-tools";

const same = (a?: string, b?: string) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();
const date = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

function ResourceCard({ r, canDelete }: { r: Resource; canDelete: boolean }) {
  return <article className="q-card resource-card">
    <div className="q-card-head"><b>{r.title}</b><span className="type-pill school-test">{r.subject}</span><small>{r.className ?? r.yearGroup} · {r.createdByName} · {date(r.createdAt)}</small>
      {canDelete && <button type="button" className="icon-btn" aria-label={`Delete ${r.title}`} onClick={() => deleteResource(r.id)}><Trash2 /></button>}</div>
    {r.description && <p className="q-text small">{r.description}</p>}
    {r.link && <a className="resource-link" href={r.link} target="_blank" rel="noreferrer"><ExternalLink /> Open link</a>}
  </article>;
}

// ---------- teachers ----------

function useShareTargets() {
  const { myClass, myTeaching } = usePlacement();
  const list = myTeaching.map((a) => ({ year: a.yearGroup, cls: a.className, subject: a.subject ?? "" }));
  if (myClass && !list.some((t) => same(t.cls, myClass.className))) list.push({ year: myClass.yearGroup, cls: myClass.className, subject: "" });
  return list;
}

export function ShareResourceButton() {
  const targets = useShareTargets();
  const { subjects } = useContent();
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState(0);
  const [error, setError] = useState("");
  if (!targets.length) return null;
  const t = targets[target];
  return <>
    <button type="button" className="role-primary-action as-button" onClick={() => setOpen(true)}><Plus /> Share a resource</button>
    {open && <Modal title="Share a resource" onClose={() => setOpen(false)}>
      <form className="admin-form modal-form" onSubmit={(e: FormEvent<HTMLFormElement>) => {
        e.preventDefault(); const d = new FormData(e.currentTarget);
        const r = shareResource({ title: String(d.get("title")), description: String(d.get("description")), link: String(d.get("link")), subject: String(d.get("subject")), yearGroup: t.year, className: t.cls });
        if (!r.ok) setError(r.error); else { setError(""); setOpen(false); }
      }}>
        <label>Share with<select className="select" value={target} onChange={(e) => setTarget(Number(e.target.value))}>{targets.map((x, i) => <option key={i} value={i}>{x.cls} · {x.year}{x.subject ? ` · ${x.subject}` : " (your class)"}</option>)}</select></label>
        <label>Title<input name="title" placeholder="e.g. Algebra revision guide" required /></label>
        <label>Description<textarea name="description" className="q-prompt" rows={3} placeholder="What it is and how to use it" /></label>
        <div className="form-row">
          <label>Link (optional)<input name="link" type="url" placeholder="https://…" /></label>
          <label>Subject<input key={target} name="subject" list="res-subjects" defaultValue={t.subject} readOnly={!!t.subject} required /></label>
        </div>
        <datalist id="res-subjects">{subjects.map((s) => <option key={s.id} value={s.name} />)}</datalist>
        <p className="form-note">Share links to documents, videos or websites. File uploads arrive with the backend.</p>
        <button type="submit" className="role-primary-action">Share</button>
        {error && <p className="auth-status">{error}</p>}
      </form>
    </Modal>}
  </>;
}

export function MySharedResources() {
  const { resources, user } = useContent();
  const mine = resources.filter((r) => r.createdBy === user?.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (!mine.length) return <Empty>You haven’t shared anything yet.</Empty>;
  return <div className="task-list">{mine.map((r) => <ResourceCard key={r.id} r={r} canDelete />)}</div>;
}

// ---------- students ----------

export function ClassResources({ limit }: { limit?: number }) {
  const { resources } = useContent();
  const { myPlacement } = usePlacement();
  if (!myPlacement) return <Empty>You haven’t been placed in a class yet.</Empty>;
  const list = resources.filter((r) => same(r.yearGroup, myPlacement.yearGroup) && (!r.className || same(r.className, myPlacement.className))).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit ?? 1000);
  if (!list.length) return <Empty>No materials shared yet.</Empty>;
  return <div className="task-list">{list.map((r) => <ResourceCard key={r.id} r={r} canDelete={false} />)}</div>;
}

export function StudyNotes({ compact = false }: { compact?: boolean }) {
  const { notes, user } = useContent();
  const [editing, setEditing] = useState<Partial<StudyNote> | null>(null);
  const [error, setError] = useState("");
  const mine = notes.filter((n) => n.userId === user?.id).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  if (!user) return <Empty>Sign in to keep notes.</Empty>;
  return <div className="task-list">
    {!compact && <div className="q-add"><span className="q-total">Only you can see your notes.</span><button type="button" className="role-primary-action as-button" onClick={() => setEditing({ title: "", body: "" })}><Plus /> New note</button></div>}
    {mine.length ? mine.slice(0, compact ? 3 : 1000).map((n) => <article key={n.id} className="q-card note-card">
      <div className="q-card-head"><b>{n.title}</b><small>{date(n.updatedAt)}</small>
        {!compact && <><button type="button" className="icon-btn" aria-label={`Edit ${n.title}`} onClick={() => setEditing(n)}><Pencil /></button><button type="button" className="icon-btn" aria-label={`Delete ${n.title}`} onClick={() => deleteNote(n.id)}><Trash2 /></button></>}</div>
      <p className="q-text small note-body">{compact ? n.body.slice(0, 120) + (n.body.length > 120 ? "…" : "") : n.body}</p>
    </article>) : <Empty>No notes yet.</Empty>}
    {editing && <Modal title={editing.id ? "Edit note" : "New note"} onClose={() => setEditing(null)}>
      <form className="admin-form modal-form" onSubmit={(e: FormEvent<HTMLFormElement>) => {
        e.preventDefault(); const d = new FormData(e.currentTarget);
        const r = saveNote({ id: editing.id, title: String(d.get("title")), body: String(d.get("body")) });
        if (!r.ok) setError(r.error); else { setError(""); setEditing(null); }
      }}>
        <label>Title<input name="title" defaultValue={editing.title} placeholder="e.g. Photosynthesis summary" /></label>
        <label>Note<textarea name="body" className="q-prompt" rows={8} defaultValue={editing.body} placeholder="Write your note" /></label>
        <button type="submit" className="role-primary-action">Save note</button>
        {error && <p className="auth-status">{error}</p>}
      </form>
    </Modal>}
  </div>;
}
