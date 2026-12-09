import type { Metadata } from "next";
import { Activity, ArrowRight, Bell, BookOpen, CalendarDays, ChartNoAxesColumnIncreasing, CircleHelp, FileText, Flag, FolderOpen, GraduationCap, House, Layers3, MessageCircle, Search, ShieldCheck, SquareCheck, UsersRound, UserRound } from "lucide-react";

import { RoleGate, UserChip } from "../_components/session";
import { navFor } from "../_components/workspaces";
import { TodayLessons } from "../_components/timetable-tools";
import { MyAssignments } from "../_components/classwork-tools";
import { StudyNotes } from "../_components/resource-tools";
import { ClassSpace, GroupList, SpaceName, StudentsSpace } from "../_components/group-tools";

import { CreateAssessmentButton, UpcomingList } from "../_components/tools";
import { NotificationBell, SearchBox } from "../_components/extra-tools";

export const metadata: Metadata = { title: "Student workspace | A-set", description: "Student learning dashboard." };


function Logo() {
  return <a href="/platform/student" className="student-logo"><GraduationCap /><b>A-set</b></a>;
}

export default function StudentPage() {
  return <RoleGate role="student"><main className="student-app">
    <aside className="student-sidebar">
      <Logo />
      <nav aria-label="Student navigation">{navFor("student").map(({ label, icon: Icon, active, tag, href }) => <a key={label} href={href} className={`${active ? "selected" : ""} ${tag ? "spaces-link" : ""}`} aria-current={active ? "page" : undefined}><Icon /><span>{label}</span>{tag && <span className="nav-new">{tag}</span>}</a>)}</nav>
      <div className="student-side-bottom"><a href="/platform/student/help"><CircleHelp /><span>Help & guidelines</span></a><div className="student-user"><span className="user-avatar"><UserRound /></span><span><b>Student account</b><small>Learning workspace</small></span></div></div>
    </aside>
    <section className="student-main">
      <header className="student-top"><div className="greeting"><span className="greeting-date">STUDENT WORKSPACE</span><h1>Your learning overview</h1><p>Access your learning tools and school information.</p></div><div className="student-top-actions"><SearchBox placeholder="Search tests, classwork, resources…" pages={navFor("student").filter((n) => n.href).map((n) => ({ label: n.label, href: n.href! }))} /><NotificationBell /><UserChip /></div></header>
      <div className="student-overview-grid">
        <article className="student-panel timetable-panel" id="my-timetable"><div className="panel-heading"><span className="panel-icon icon-lavender"><CalendarDays /></span><div><h2>Today’s lessons</h2><p>From your class timetable</p></div><a href="/platform/student/timetable" className="panel-action">View timetable <ArrowRight /></a></div><TodayLessons scope="student" /></article>
        <article className="next-up-panel"><div className="next-up-label"><span><Activity /></span><div><h2>Assessments</h2><p>Practice and scheduled assessments</p></div></div><div className="next-up-list"><UpcomingList view="student" limit={3} empty="No assessments coming up." /></div><div className="next-up-actions"><CreateAssessmentButton kind="mock" label="Practice mock" variant="link" /><a className="start-practice" href="/platform/student/assessments">View assessments <ArrowRight /></a></div></article>
        <article className="student-panel assignments-panel" id="assignments"><div className="panel-heading"><span className="panel-icon icon-lilac"><FileText /></span><div><h2>Assignments</h2><p>Classwork and submissions</p></div><a href="/platform/student/assignments" className="panel-action">All <ArrowRight /></a></div><MyAssignments compact /></article>
      </div>
      <section className="student-spaces-section" id="student-spaces"><div className="student-section-heading"><span className="section-heading-icon"><UsersRound /></span><div><h2>Student spaces</h2><p>Student collaboration spaces</p></div><a href="/platform/student/spaces">Open spaces <ArrowRight /></a></div><div className="design-grid two-wide spaces-pair"><article className="student-panel role-panel"><h3 className="list-title"><UsersRound /> Class space · <SpaceName kind="class" /></h3><ClassSpace as="student" /></article><article className="student-panel role-panel"><h3 className="list-title"><UsersRound /> Students’ space · <SpaceName kind="class" /></h3><StudentsSpace /></article></div></section>
      <section className="workspace-section" id="resources"><div className="student-section-heading"><span className="section-heading-icon stack-icon"><Layers3 /></span><div><h2>My workspace</h2><p>Personal study and group work</p></div></div><div className="workspace-grid"><article className="workspace-card"><div className="workspace-card-head"><span className="workspace-icon note-icon"><FileText /></span><span><h3>Study notes</h3><p>Personal notes and study materials</p></span></div><StudyNotes compact /><a className="panel-action" href="/platform/student/resources">All notes <ArrowRight /></a></article><article className="workspace-card"><div className="workspace-card-head"><span className="workspace-icon group-icon"><UsersRound /></span><span><h3>Group study & projects</h3><p>Your active groups</p></span></div><GroupList which="active" compact /><a className="panel-action" href="/platform/student/groups">All groups <ArrowRight /></a></article></div></section>
      <footer className="student-footer" id="guidelines"><span><ShieldCheck /> School community guidelines apply</span><i /><a href="/platform/student/help"><Flag /> Report a concern</a></footer>
    </section>
  </main></RoleGate>;
}
