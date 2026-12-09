"use client";
// Direct (one-to-one) messages. Who can message whom is decided by canMessage() in lib/demo-store.ts.
import { useEffect, useMemo, useRef, useState } from "react";
import { MessageSquarePlus, Search, Send } from "lucide-react";
import { canMessage, institutionUsers, markConversationRead, ROLE_LABEL, sendDirectMessage, type User } from "@/lib/demo-store";
import { Empty, useContent } from "./base";

const time = (iso: string) => new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export function DirectMessages() {
  const { dms, user, institution, assignments, guardianLinks } = useContent();
  // "Parent/guardian of Tobi" helps staff know who they're talking to.
  const roleText = (u: User) => u.roles.includes("guardian") ? `Parent/guardian of ${guardianLinks.filter((l) => l.guardianId === u.id && l.status === "active").map((l) => l.studentName).join(", ") || "—"}` : u.roles.map((r) => ROLE_LABEL[r]).join(" + ");
  const [active, setActive] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [filter, setFilter] = useState("");
  const people = institution ? institutionUsers(institution.id) : [];
  const contacts = user ? people.filter((p) => canMessage(user, p, assignments)) : [];

  // Conversations: everyone I've exchanged a message with, newest first.
  const convos = useMemo(() => {
    if (!user) return [];
    const map = new Map<string, { other: string; last: string; text: string; unread: number }>();
    for (const m of dms) {
      if (m.fromId !== user.id && m.toId !== user.id) continue;
      const other = m.fromId === user.id ? m.toId : m.fromId;
      const c = map.get(other) ?? { other, last: "", text: "", unread: 0 };
      if (m.createdAt > c.last) { c.last = m.createdAt; c.text = m.text; }
      if (m.toId === user.id && !m.readAt) c.unread++;
      map.set(other, c);
    }
    return [...map.values()].sort((a, b) => b.last.localeCompare(a.last));
  }, [dms, user]);

  const current = active ?? convos[0]?.other ?? null;
  useEffect(() => { if (current) markConversationRead(current); }, [current, dms.length]);

  if (!user) return <Empty>Sign in to see your messages.</Empty>;
  const byId = (id: string) => people.find((p) => p.id === id);
  const shown = contacts.filter((c) => c.name.toLowerCase().includes(filter.toLowerCase()));

  return <div className="dm">
    <aside className="dm-list">
      <button type="button" className="role-primary-action as-button dm-new" onClick={() => setPicking(!picking)}><MessageSquarePlus /> New message</button>
      {picking && <div className="dm-picker">
        <label className="dm-search"><Search /><input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Search people" autoFocus /></label>
        {shown.length ? shown.map((c) => <button type="button" key={c.id} onClick={() => { setActive(c.id); setPicking(false); setFilter(""); }}><b>{c.name}</b><small>{roleText(c)}</small></button>) : <small className="muted">No one you can message{filter ? " matches" : " yet"}.</small>}
      </div>}
      {convos.length ? convos.map((c) => { const o = byId(c.other); return <button type="button" key={c.other} className={`dm-convo ${current === c.other ? "active" : ""}`} onClick={() => setActive(c.other)}>
        <span><b>{o?.name ?? "Former member"}</b><small>{c.text}</small></span>{c.unread > 0 && <em>{c.unread}</em>}
      </button>; }) : !picking && <small className="muted dm-hint">No conversations yet. Start one with “New message”.</small>}
      <p className="form-note">{user.roles.includes("guardian") ? "You can message the school admin and your child’s teachers." : user.roles.includes("student") && user.roles.length === 1 ? "You can message your teachers and the admin." : "You can message staff, students you teach, and their parents/guardians."}</p>
    </aside>
    {current && byId(current) ? <Thread other={byId(current)!} canSend={canMessage(user, byId(current)!, assignments)} /> : <div className="dm-thread"><Empty>Choose a conversation or start a new one.</Empty></div>}
  </div>;
}

function Thread({ other, canSend }: { other: User; canSend: boolean }) {
  const { dms, user } = useContent();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const list = dms.filter((m) => (m.fromId === user?.id && m.toId === other.id) || (m.fromId === other.id && m.toId === user?.id));
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [list.length]);
  return <div className="dm-thread">
    <header><b>{other.name}</b><small>{other.roles.map((r) => ROLE_LABEL[r]).join(" + ")}</small></header>
    <div className="space-messages">
      {list.length ? list.map((m) => <div key={m.id} className={`space-msg ${m.fromId === user?.id ? "me" : ""}`}><small>{time(m.createdAt)}{m.fromId === user?.id && m.readAt ? " · Read" : ""}</small><p>{m.text}</p></div>) : <Empty>Say hello to {other.name}.</Empty>}
      <div ref={end} />
    </div>
    {canSend ? <form className="role-space-composer" onSubmit={(e) => { e.preventDefault(); const r = sendDirectMessage(other.id, text); if (r.ok) { setText(""); setError(""); } else setError(r.error); }}>
      <input value={text} onChange={(e) => setText(e.target.value)} placeholder={`Message ${other.name}`} aria-label="Message" />
      <button type="submit" aria-label="Send" disabled={!text.trim()}><Send /></button>
    </form> : <p className="form-note">You can no longer message {other.name}.</p>}
    {error && <p className="auth-status">{error}</p>}
  </div>;
}

export function UnreadCount() {
  const { dms, user } = useContent();
  if (!user) return <>—</>;
  return <>{dms.filter((m) => m.toId === user.id && !m.readAt).length}</>;
}
