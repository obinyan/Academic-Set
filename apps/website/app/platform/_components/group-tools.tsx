"use client";
// Groups (study groups & group projects) and class/year spaces.
import { useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { Archive, ArrowLeft, CircleCheck, Clock, ExternalLink, Lock, NotebookPen, Plus, Send, ShieldCheck, UsersRound } from "lucide-react";
import {
  canViewGroup, createGroupProject, createStudyGroup, DURATION_LABEL, groupIsActive, institutionUsers, postToGroup, returnGroupWork, setClassPresident, studentsSpaceKey, submitGroupWork,
  type Group, type GroupDuration, type User,
} from "@/lib/demo-store";
import { Empty, Modal, useContent } from "./base";
import { usePlacement } from "./people-tools";
import { useSelectedYear } from "./session";
import { SpaceChat } from "./tools";

const same = (a?: string, b?: string) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();
const DURATIONS = Object.keys(DURATION_LABEL) as GroupDuration[];
export const groupHref = (id: string) => `/platform/group?id=${id}`;
const fmt = (iso: string) => new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function timeLeft(g: Group) {
  const ms = new Date(g.endsAt).getTime() - Date.now();
  if (ms <= 0) return "Ended";
  const d = Math.floor(ms / 86400000), h = Math.floor((ms % 86400000) / 3600000), m = Math.floor((ms % 3600000) / 60000);
  return d ? `${d}d ${h}h left` : h ? `${h}h ${m}m left` : `${m}m left`;
}
function progress(g: Group) {
  const s = new Date(g.startsAt).getTime(), e = new Date(g.endsAt).getTime();
  return Math.max(0, Math.min(100, Math.round(((Date.now() - s) / (e - s)) * 100)));
}

/** Re-render every 30s so time-left and auto-locking stay current. */
function useMinuteTick() {
  const [, set] = useState(0);
  useEffect(() => { const i = setInterval(() => set((n) => n + 1), 30000); return () => clearInterval(i); }, []);
}

function MemberPicker({ pool, selected, setSelected, min, withClass = false }: { pool: User[]; selected: string[]; setSelected: (v: string[]) => void; min: number; withClass?: boolean }) {
  const [q, setQ] = useState("");
  const { placementOf } = usePlacement();
  const list = pool.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()));
  return <div className="member-picker">
    <input className="q-option-text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search students" aria-label="Search students" />
    <div className="member-list">{list.length ? list.map((p) => <label key={p.id} className={selected.includes(p.id) ? "chosen" : ""}>
      <input type="checkbox" checked={selected.includes(p.id)} onChange={(e) => setSelected(e.target.checked ? [...selected, p.id] : selected.filter((x) => x !== p.id))} />{p.name}{withClass && <small className="muted"> · {placementOf(p.id)?.className}</small>}
    </label>) : <small className="muted">No students found.</small>}</div>
    <small className="form-note">{selected.length} selected · a group needs at least {min === 1 ? "you plus one classmate" : `${min} students`}.</small>
  </div>;
}

function DurationPicker({ value, setValue, sessionEnd }: { value: GroupDuration; setValue: (v: GroupDuration) => void; sessionEnd?: string }) {
  return <div className="access-segment small methods" role="radiogroup" aria-label="Timeline">
    {DURATIONS.map((d) => <button type="button" key={d} role="radio" aria-checked={value === d} className={value === d ? "active" : ""} onClick={() => setValue(d)}>{DURATION_LABEL[d]}{d === "session" && sessionEnd ? ` (to ${sessionEnd})` : ""}</button>)}
  </div>;
}

// ---------- students ----------

export function StartStudyGroupButton() {
  const { user, institution, role } = useContent();
  const { people, placementOf, myPlacement } = usePlacement();
  const [open, setOpen] = useState(false);
  const [members, setMembers] = useState<string[]>([]);
  const [duration, setDuration] = useState<GroupDuration>("3d");
  const [error, setError] = useState("");
  if (role !== "student") return null;
  const pool = people.filter((p) => p.id !== user?.id && p.roles.includes("student") && !!myPlacement && same(placementOf(p.id)?.yearGroup, myPlacement.yearGroup));
  return <>
    <button type="button" className="role-primary-action as-button" onClick={() => setOpen(true)}><Plus /> Start a study group</button>
    {open && <Modal title="Start a study group" onClose={() => setOpen(false)}>
      {!myPlacement ? <Empty>You need to be placed in a class first.</Empty> : <form className="admin-form modal-form" onSubmit={(e: FormEvent<HTMLFormElement>) => {
        e.preventDefault(); const d = new FormData(e.currentTarget);
        const r = createStudyGroup({ title: String(d.get("title")), purpose: String(d.get("purpose")), memberIds: members, duration });
        if (!r.ok) return setError(r.error);
        window.location.href = groupHref(r.value.id);
      }}>
        <label>Group name<input name="title" placeholder="e.g. Algebra study circle" required /></label>
        <label>What will you study? (optional)<input name="purpose" placeholder="e.g. Revise chapters 3–4 before the test" /></label>
        <label>Add classmates from {myPlacement.yearGroup}</label>
        <MemberPicker pool={pool} selected={members} setSelected={(v) => { setMembers(v); setError(""); }} min={1} />
        <label>How long should the group run?</label>
        <DurationPicker value={duration} setValue={setDuration} sessionEnd={institution?.sessionEnd} />
        <p className="form-note">When the time is up the group locks automatically and moves to your archive. You can still read it, but nobody can post. Groups follow the community guidelines and may be reviewed by your institution.</p>
        <button type="submit" className="role-primary-action">Create group</button>
        {error && <p className="auth-status">{error}</p>}
      </form>}
    </Modal>}
  </>;
}

export function GroupList({ which, compact = false }: { which: "active" | "archived"; compact?: boolean }) {
  useMinuteTick();
  const { groups, user } = useContent();
  if (!user) return null;
  const list = groups.filter((g) => g.memberIds.includes(user.id) || g.createdBy === user.id)
    .filter((g) => (which === "active") === groupIsActive(g)).sort((a, b) => (which === "active" ? a.endsAt.localeCompare(b.endsAt) : b.endsAt.localeCompare(a.endsAt)));
  if (!list.length) return <Empty>{which === "active" ? "No active groups." : "No archived groups yet."}</Empty>;
  return <div className={compact ? "task-list" : "group-grid"}>{list.slice(0, compact ? 3 : 1000).map((g) => <GroupCard key={g.id} g={g} />)}</div>;
}

function GroupCard({ g }: { g: Group }) {
  const { institution } = useContent();
  const names = (institution ? institutionUsers(institution.id) : []).filter((u) => g.memberIds.includes(u.id)).map((u) => u.name.split(" ")[0]);
  const active = groupIsActive(g);
  return <a className="q-card group-card" href={groupHref(g.id)}>
    <div className="q-card-head"><b>{g.title}</b><span className={`type-pill ${g.kind === "project" ? "exam" : "mock"}`}>{g.kind === "project" ? "Group project" : "Group study"}</span></div>
    <small className="muted">{g.kind === "project" ? `${g.subject} · set by ${g.createdByName}` : `Started by ${g.createdByName}`} · {names.join(", ")}</small>
    <div className="group-time"><div className="bar"><i style={{ width: `${progress(g)}%` }} /></div><span>{active ? <><Clock /> {timeLeft(g)}</> : <><Archive /> Archived {new Date(g.endsAt).toLocaleDateString()}</>}</span></div>
    {g.kind === "project" && <small className="muted">{g.returnedAt ? `Marked ${g.mark}/${g.maxMarks}` : g.submission ? "Submitted" : "Not submitted yet"}</small>}
  </a>;
}

export function ActiveGroupCount() {
  const { groups, user } = useContent();
  if (!user) return <>—</>;
  return <>{groups.filter((g) => g.memberIds.includes(user.id) && groupIsActive(g)).length}</>;
}

// ---------- teachers: assign group projects ----------

/** Years (and subjects) this teacher can assign projects in. */
function useProjectTargets() {
  const { myClass, myTeaching } = usePlacement();
  const list: { year: string; subject: string }[] = [];
  for (const a of myTeaching) if (!list.some((t) => same(t.year, a.yearGroup) && same(t.subject, a.subject))) list.push({ year: a.yearGroup, subject: a.subject ?? "" });
  if (myClass && !list.some((t) => same(t.year, myClass.yearGroup))) list.push({ year: myClass.yearGroup, subject: "" });
  return list;
}

export function AssignProjectButton() {
  const targets = useProjectTargets();
  const { studentsIn } = usePlacement();
  const { institution } = useContent();
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState(0);
  const [members, setMembers] = useState<string[]>([]);
  const [duration, setDuration] = useState<GroupDuration>("2w");
  const [error, setError] = useState("");
  if (!targets.length) return null;
  const t = targets[target];
  const pool = studentsIn(t.year).map((x) => x.u);
  return <>
    <button type="button" className="role-primary-action as-button" onClick={() => setOpen(true)}><Plus /> Assign group project</button>
    {open && <Modal title="Assign a group project" onClose={() => setOpen(false)}>
      <form className="admin-form modal-form" onSubmit={(e: FormEvent<HTMLFormElement>) => {
        e.preventDefault(); const d = new FormData(e.currentTarget);
        const r = createGroupProject({ title: String(d.get("title")), purpose: String(d.get("purpose")), subject: String(d.get("subject")), yearGroup: t.year, memberIds: members, duration, maxMarks: Number(d.get("marks")) });
        if (!r.ok) return setError(r.error);
        setOpen(false); setMembers([]); setError("");
      }}>
        <label>Year<select className="select" value={target} onChange={(e) => { setTarget(Number(e.target.value)); setMembers([]); }}>{targets.map((x, i) => <option key={i} value={i}>{x.year}{x.subject ? ` · ${x.subject}` : " (your class’s year)"}</option>)}</select></label>
        <label>Project title<input name="title" placeholder="e.g. Statistics survey project" required /></label>
        <label>Brief<textarea name="purpose" className="q-prompt" rows={3} placeholder="What the group has to do and hand in" required /></label>
        <div className="form-row"><label>Subject<input key={target} name="subject" defaultValue={t.subject} readOnly={!!t.subject} required /></label><label>Marks out of<input name="marks" type="number" min={1} max={100} defaultValue={20} required /></label></div>
        <label>Group members (any class in {t.year})</label>
        <MemberPicker withClass pool={pool} selected={members} setSelected={(v) => { setMembers(v); setError(""); }} min={2} />
        <label>Timeline</label>
        <DurationPicker value={duration} setValue={setDuration} sessionEnd={institution?.sessionEnd} />
        <p className="form-note">The group gets a private page to work and submit. It locks automatically when the timeline ends.</p>
        <button type="submit" className="role-primary-action">Assign project</button>
        {error && <p className="auth-status">{error}</p>}
      </form>
    </Modal>}
  </>;
}

export function TeacherProjects() {
  useMinuteTick();
  const { groups, user, institution } = useContent();
  const mine = groups.filter((g) => g.kind === "project" && g.createdBy === user?.id).sort((a, b) => b.startsAt.localeCompare(a.startsAt));
  if (!mine.length) return <Empty>No group projects assigned yet.</Empty>;
  const people = institution ? institutionUsers(institution.id) : [];
  return <div className="role-table-wrap"><table className="role-table">
    <thead><tr><th>Project</th><th>Year / class</th><th>Members</th><th>Timeline</th><th>Status</th><th></th></tr></thead>
    <tbody>{mine.map((g) => <tr key={g.id}><td><b>{g.title}</b></td><td>{g.className ?? `${g.yearGroup} (mixed classes)`}</td><td>{people.filter((u) => g.memberIds.includes(u.id)).map((u) => u.name).join(", ")}</td>
      <td>{groupIsActive(g) ? timeLeft(g) : "Ended"}</td>
      <td><span className={`status-pill ${g.returnedAt ? "approved" : g.submission ? "filed" : ""}`}>{g.returnedAt ? `Marked ${g.mark}/${g.maxMarks}` : g.submission ? "Submitted · to mark" : "Working"}</span></td>
      <td><a className="dev-secondary" href={groupHref(g.id)}>Open</a></td></tr>)}</tbody>
  </table></div>;
}

// ---------- admin oversight ----------

export function GroupsOversight() {
  useMinuteTick();
  const { groups, institution, groupPosts } = useContent();
  const people = institution ? institutionUsers(institution.id) : [];
  if (!groups.length) return <Empty>No groups yet.</Empty>;
  return <div className="role-table-wrap"><table className="role-table">
    <thead><tr><th>Group</th><th>Type</th><th>Class</th><th>Members</th><th>Posts</th><th>Status</th><th></th></tr></thead>
    <tbody>{[...groups].sort((a, b) => b.startsAt.localeCompare(a.startsAt)).map((g) => <tr key={g.id}><td><b>{g.title}</b></td><td>{g.kind === "project" ? "Group project" : "Group study"}</td><td>{g.className ?? `${g.yearGroup} (mixed)`}</td>
      <td>{people.filter((u) => g.memberIds.includes(u.id)).map((u) => u.name).join(", ")}</td><td>{groupPosts.filter((p) => p.groupId === g.id).length}</td>
      <td>{groupIsActive(g) ? <span className="status-pill filed">{timeLeft(g)}</span> : <span className="status-pill">Archived</span>}</td>
      <td><a className="dev-secondary" href={groupHref(g.id)}>View</a></td></tr>)}</tbody>
  </table></div>;
}

// ---------- the group page ----------

export function GroupScreen() {
  useMinuteTick();
  const params = useSearchParams();
  const { groups, groupPosts, user, institution, ready } = useContent();
  const g = groups.find((x) => x.id === params.get("id"));
  if (!ready) return null;
  if (!user) return <Empty>Sign in to open this group.</Empty>;
  if (!g || !canViewGroup(user, g)) return <Empty>This group doesn’t exist, or it’s private to its members.</Empty>;
  const active = groupIsActive(g);
  const member = g.memberIds.includes(user.id);
  const canPost = active && (member || g.createdBy === user.id);
  const people = institution ? institutionUsers(institution.id) : [];
  const members = people.filter((u) => g.memberIds.includes(u.id));
  const posts = groupPosts.filter((p) => p.groupId === g.id);
  const back = user.roles.includes("admin") && !member ? "/platform/admin/students" : user.roles.includes("student") ? "/platform/student/groups" : `/platform/${user.roles.find((r) => r === "class-teacher" || r === "subject-teacher") ?? "admin"}/groups`;

  return <div className="assess-screen">
    <a className="access-back" href={back}><ArrowLeft /> Back to groups</a>
    <header className="assess-head group-head">
      <div>
        <span className={`type-pill ${g.kind === "project" ? "exam" : "mock"}`}>{g.kind === "project" ? "Group project" : "Group study"}</span>
        <h2>{g.title}</h2>
        <p>{g.kind === "project" ? `${g.subject} · ${g.className ?? g.yearGroup} · set by ${g.createdByName}` : `Started by ${g.createdByName} · ${g.yearGroup}`} · {members.map((m) => m.name).join(", ")}</p>
      </div>
      <div className="group-timeline">
        <small>{DURATION_LABEL[g.duration]} · {fmt(g.startsAt)} → {fmt(g.endsAt)}</small>
        <div className="bar"><i style={{ width: `${progress(g)}%` }} /></div>
        <b>{active ? <><Clock /> {timeLeft(g)}</> : <><Lock /> Locked and archived</>}</b>
      </div>
    </header>
    {!active && <p className="exam-warning"><Archive /> This group’s timeline has ended. It’s archived: you can read everything, but no one can post or submit.</p>}
    {!member && <p className="exam-warning"><ShieldCheck /> You’re viewing this group for {g.createdBy === user.id ? "the project you set" : "monitoring"}. Members are told groups follow the community guidelines.</p>}
    {g.purpose && <article className="student-panel role-panel"><h3 className="list-title"><NotebookPen /> {g.kind === "project" ? "Project brief" : "What we’re studying"}</h3><p className="q-text small">{g.purpose}</p></article>}
    <div className="design-grid two-wide">
      <article className="student-panel role-panel"><h3 className="list-title"><UsersRound /> Discussion</h3><GroupPosts group={g} kind="message" canPost={canPost} posts={posts} /></article>
      <article className="student-panel role-panel"><h3 className="list-title"><NotebookPen /> Shared notes</h3><GroupPosts group={g} kind="note" canPost={canPost} posts={posts} /></article>
    </div>
    {g.kind === "project" && <ProjectSubmission g={g} member={member} active={active} isTeacher={g.createdBy === user.id} />}
    <p className="form-note">Everything here is private to the group{g.kind === "project" ? " and the teacher who set the project" : ""}. Groups follow the community guidelines and may be reviewed by the institution’s admin.</p>
  </div>;
}

function GroupPosts({ group, kind, canPost, posts }: { group: Group; kind: "message" | "note"; canPost: boolean; posts: ReturnType<typeof useContent>["groupPosts"] }) {
  const { user } = useContent();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const list = posts.filter((p) => p.kind === kind);
  return <div className="space-chat">
    <div className={kind === "note" ? "note-board" : "space-messages"}>
      {list.length ? list.map((p) => kind === "note"
        ? <div key={p.id} className="note-tile"><p>{p.text}</p><small>{p.userName} · {fmt(p.createdAt)}</small></div>
        : <div key={p.id} className={`space-msg ${p.userId === user?.id ? "me" : ""}`}><small>{p.userName} · {fmt(p.createdAt)}</small><p>{p.text}</p></div>)
        : <Empty>{kind === "note" ? "No shared notes yet." : "No messages yet."}</Empty>}
    </div>
    {canPost && <form className="role-space-composer" onSubmit={(e) => { e.preventDefault(); const r = postToGroup(group.id, text, kind); if (r.ok) { setText(""); setError(""); } else setError(r.error); }}>
      <input value={text} onChange={(e) => setText(e.target.value)} placeholder={kind === "note" ? "Add a note for the group" : "Message the group"} aria-label={kind === "note" ? "Note" : "Message"} />
      <button type="submit" aria-label="Post" disabled={!text.trim()}>{kind === "note" ? <Plus /> : <Send />}</button>
    </form>}
    {error && <p className="auth-status">{error}</p>}
  </div>;
}

function ProjectSubmission({ g, member, active, isTeacher }: { g: Group; member: boolean; active: boolean; isTeacher: boolean }) {
  const [text, setText] = useState(g.submission?.text ?? "");
  const [link, setLink] = useState(g.submission?.link ?? "");
  const [mark, setMark] = useState(g.mark !== undefined ? String(g.mark) : "");
  const [feedback, setFeedback] = useState(g.feedback ?? "");
  const [error, setError] = useState("");
  return <article className="student-panel role-panel">
    <h3 className="list-title"><CircleCheck /> Group submission</h3>
    {g.submission ? <div className="mark-q">
      <b>Submitted by {g.submission.submittedByName} · {fmt(g.submission.submittedAt)}</b>
      {g.submission.text && <p className="q-answer">{g.submission.text}</p>}
      {g.submission.link && <a className="resource-link" href={g.submission.link} target="_blank" rel="noreferrer"><ExternalLink /> Open link</a>}
    </div> : <Empty>{active ? "Not submitted yet. Any member can submit for the whole group." : "Nothing was submitted before the timeline ended."}</Empty>}
    {g.returnedAt && <p className="q-answer correct"><span>Mark:</span> {g.mark}/{g.maxMarks}{g.feedback ? ` · ${g.feedback}` : ""}</p>}
    {member && active && !g.returnedAt && <div className="attempt-marker">
      <textarea className="q-prompt" rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="Your group’s write-up" />
      <input className="q-option-text" value={link} onChange={(e) => setLink(e.target.value)} placeholder="Link to your work (optional)" />
      <div className="q-add"><span className="q-total">{g.submission ? "Submitting again replaces the earlier version." : `Out of ${g.maxMarks} marks.`}</span><button type="button" className="role-primary-action as-button" onClick={() => { const r = submitGroupWork(g.id, text, link); setError(r.ok ? "" : r.error); }}><Send /> {g.submission ? "Resubmit" : "Submit for the group"}</button></div>
    </div>}
    {isTeacher && g.submission && <div className="inline-form small">
      <label className="q-marks">Mark<input type="number" min={0} max={g.maxMarks} value={mark} onChange={(e) => setMark(e.target.value)} />/ {g.maxMarks}</label>
      <input value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Feedback for the group" aria-label="Feedback" />
      <button type="button" className="dev-secondary" disabled={mark === ""} onClick={() => returnGroupWork(g.id, Number(mark), feedback)}><CircleCheck /> {g.returnedAt ? "Update mark" : "Return to group"}</button>
    </div>}
    {error && <p className="auth-status">{error}</p>}
  </article>;
}

// ---------- class & year spaces ----------

/** One space per class, shared by the class teacher and the students in that class. */
export function ClassSpace({ as }: { as: "teacher" | "student" }) {
  const { myClass, myPlacement } = usePlacement();
  const place = as === "teacher" ? myClass : myPlacement;
  if (!place) return <Empty>{as === "teacher" ? "Your admin hasn’t assigned you a class yet." : "You haven’t been placed in a class yet."}</Empty>;
  return <SpaceChat space={`class:${place.yearGroup}:${place.className}`} empty={`No messages in ${place.className} yet. Start the conversation.`} />;
}

/** One space per year group for its students; the year admin can monitor it. */
export function YearSpace({ readOnly = false, year }: { readOnly?: boolean; year?: string | null }) {
  const { myPlacement } = usePlacement();
  const y = year ?? myPlacement?.yearGroup;
  if (!y) return <Empty>You haven’t been placed in a class yet.</Empty>;
  return <SpaceChat space={`year:${y}`} readOnly={readOnly} empty={`No messages in the ${y} space yet.`} />;
}

/** Students-only space for a class. No teachers; the class president moderates; the general admin can review. */
export function StudentsSpace() {
  const { myPlacement, byId } = usePlacement();
  const { classLeads, user } = useContent();
  if (!myPlacement) return <Empty>You haven’t been placed in a class yet.</Empty>;
  const lead = classLeads.find((l) => same(l.yearGroup, myPlacement.yearGroup) && same(l.className, myPlacement.className));
  const president = lead ? byId(lead.presidentId) : undefined;
  return <>
    <p className="form-note space-mod">{president ? <>Moderated by <b>{president.name}</b> (class president).</> : "No class president yet. Your class teacher appoints one."}</p>
    <SpaceChat space={studentsSpaceKey(myPlacement.yearGroup, myPlacement.className)} canModerate={!!user && lead?.presidentId === user.id} badgeFor={(uid) => (uid === lead?.presidentId ? "Class president" : undefined)} empty={`No messages in the ${myPlacement.className} students’ space yet.`} />
  </>;
}

/** Class teacher appoints the student who moderates the class's students-only space. */
export function ClassPresidentPicker() {
  const { myClass, studentsIn, byId } = usePlacement();
  const { classLeads } = useContent();
  const [msg, setMsg] = useState("");
  if (!myClass) return <Empty>Your admin hasn’t assigned you a class yet.</Empty>;
  const lead = classLeads.find((l) => same(l.yearGroup, myClass.yearGroup) && same(l.className, myClass.className));
  const students = studentsIn(myClass.yearGroup, myClass.className);
  return <div className="years-tool">
    <p className="muted-text">Your class has a students-only space you can’t see. The class president moderates it (they can remove messages). The general admin can review it if needed.</p>
    <div className="inline-form small">
      <select className="select" value={lead?.presidentId ?? ""} onChange={(e) => { const r = setClassPresident(myClass.yearGroup, myClass.className, e.target.value); setMsg(r.ok ? (e.target.value ? `${byId(e.target.value)?.name} is now class president.` : "Class president removed.") : r.error); }} aria-label="Class president">
        <option value="">No class president</option>
        {students.map(({ u }) => <option key={u.id} value={u.id}>{u.name}</option>)}
      </select>
    </div>
    {msg && <p className="auth-status ok">{msg}</p>}
  </div>;
}

/** General admin: review (and moderate) any class's students-only space. */
export function StudentSpacesOversight() {
  const { years, classLeads } = useContent();
  const { byId } = usePlacement();
  const options = years.flatMap((y) => y.classes.map((c) => ({ year: y.name, cls: c })));
  const [sel, setSel] = useState(0);
  if (!options.length) return <Empty>No classes yet.</Empty>;
  const o = options[Math.min(sel, options.length - 1)];
  const lead = classLeads.find((l) => same(l.yearGroup, o.year) && same(l.className, o.cls));
  return <div className="years-tool">
    <div className="inline-form small">
      <select className="select" value={sel} onChange={(e) => setSel(Number(e.target.value))} aria-label="Class">{options.map((x, i) => <option key={i} value={i}>{x.year} · {x.cls}</option>)}</select>
      <span className="muted">Class president: {lead ? byId(lead.presidentId)?.name : "none"}</span>
    </div>
    <SpaceChat space={studentsSpaceKey(o.year, o.cls)} readOnly canModerate badgeFor={(uid) => (uid === lead?.presidentId ? "Class president" : undefined)} empty="No messages in this space." />
  </div>;
}

export function YearSpaceMonitor() {
  const { year } = useSelectedYear();
  return <YearSpace readOnly year={year} />;
}

export function SpaceName({ kind }: { kind: "class" | "year" }) {
  const { myPlacement, myClass } = usePlacement();
  const p = myPlacement ?? myClass;
  return <>{p ? (kind === "class" ? p.className : p.yearGroup) : "—"}</>;
}
