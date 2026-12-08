import type { Metadata } from "next";
import { Activity, ArrowRight, Bell, BookOpen, CalendarDays, ChartNoAxesColumnIncreasing, CircleHelp, FileText, Flag, FolderOpen, GraduationCap, House, Layers3, MessageCircle, Search, ShieldCheck, SquareCheck, UsersRound, UserRound } from "lucide-react";

import { RoleGate, UserChip } from "../_components/session";

export const metadata: Metadata = { title: "Student workspace | A-set", description: "Student learning dashboard." };

const nav = [
  { label: "Home", icon: House, active: true },
  { label: "My timetable", icon: CalendarDays },
  { label: "My subjects", icon: BookOpen },
  { label: "Assignments", icon: FileText },
  { label: "Assessments", icon: SquareCheck },
  { label: "Results", icon: ChartNoAxesColumnIncreasing },
  { label: "Resources", icon: FolderOpen },
  { label: "Spaces", icon: UsersRound, space: true },
  { label: "Messages", icon: MessageCircle },
  { label: "Profile", icon: UserRound },
];

function Logo() {
  return <a href="/platform/student" className="student-logo"><GraduationCap /><b>A-set</b></a>;
}

export default function StudentPage() {
  return <RoleGate role="student"><main className="student-app">
    <aside className="student-sidebar">
      <Logo />
      <nav aria-label="Student navigation">{nav.map(({ label, icon: Icon, active, space }) => <a key={label} href={space ? "#student-spaces" : `#${label.toLowerCase().replaceAll(" ", "-")}`} className={`${active ? "selected" : ""} ${space ? "spaces-link" : ""}`}><Icon /><span>{label}</span>{space && <span className="nav-new">SPACES</span>}</a>)}</nav>
      <div className="student-side-bottom"><a href="#guidelines"><CircleHelp /><span>Help & guidelines</span></a><div className="student-user"><span className="user-avatar"><UserRound /></span><span><b>Student account</b><small>Learning workspace</small></span></div></div>
    </aside>
    <section className="student-main">
      <header className="student-top"><div className="greeting"><span className="greeting-date">STUDENT WORKSPACE</span><h1>Your learning overview</h1><p>Access your learning tools and school information.</p></div><div className="student-top-actions"><label className="student-search"><Search /><input aria-label="Search" placeholder="Search" /></label><button className="bell-button" aria-label="Notifications"><Bell /></button><UserChip /></div></header>
      <div className="student-overview-grid">
        <article className="student-panel timetable-panel" id="my-timetable"><div className="panel-heading"><span className="panel-icon icon-lavender"><CalendarDays /></span><div><h2>My timetable</h2><p>Lessons and schedule</p></div><a href="#my-timetable" className="panel-action">View timetable <ArrowRight /></a></div><div className="platform-empty"><CalendarDays /><span>No timetable information available.</span></div></article>
        <article className="next-up-panel"><div className="next-up-label"><span><Activity /></span><div><h2>Assessments</h2><p>Practice and scheduled assessments</p></div></div><div className="platform-empty platform-empty-light"><SquareCheck /><span>No assessments available.</span></div><a className="start-practice" href="#assessments">View assessments <ArrowRight /></a></article>
        <article className="student-panel assignments-panel" id="assignments"><div className="panel-heading"><span className="panel-icon icon-lilac"><FileText /></span><div><h2>Assignments</h2><p>Classwork and submissions</p></div></div><div className="platform-empty"><FileText /><span>No assignments available.</span></div></article>
      </div>
      <section className="student-spaces-section" id="student-spaces"><div className="student-section-heading"><span className="section-heading-icon"><UsersRound /></span><div><h2>Student spaces</h2><p>Student collaboration spaces</p></div><a href="#student-spaces">Open spaces <ArrowRight /></a></div><article className="student-panel"><div className="platform-empty"><MessageCircle /><span>No student spaces available.</span></div></article></section>
      <section className="workspace-section" id="resources"><div className="student-section-heading"><span className="section-heading-icon stack-icon"><Layers3 /></span><div><h2>My workspace</h2><p>Personal study and group work</p></div></div><div className="workspace-grid"><article className="workspace-card"><div className="workspace-card-head"><span className="workspace-icon note-icon"><FileText /></span><span><h3>Study notes</h3><p>Personal notes and study materials</p></span></div><div className="platform-empty"><FileText /><span>No notes available.</span></div></article><article className="workspace-card"><div className="workspace-card-head"><span className="workspace-icon group-icon"><UsersRound /></span><span><h3>Group projects</h3><p>Shared workspaces and projects</p></span></div><div className="platform-empty"><UsersRound /><span>No projects available.</span></div></article></div></section>
      <footer className="student-footer" id="guidelines"><span><ShieldCheck /> School community guidelines apply</span><i /><a href="#student-spaces"><Flag /> Report a concern</a></footer>
    </section>
  </main></RoleGate>;
}
