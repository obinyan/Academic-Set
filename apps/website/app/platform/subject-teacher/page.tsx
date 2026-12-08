import type { Metadata } from "next";
import { ArrowRight, BarChart3, BellRing, BookOpen, CalendarDays, CheckSquare, ClipboardCheck, FileText, House, Layers3, MessageCircle, UsersRound } from "lucide-react";
import { EmptyState, RoleDashboard } from "../_components/role-dashboard";

export const metadata: Metadata = { title: "Subject teacher workspace | A-set", description: "Subject teacher dashboard." };

const nav = [
  { label: "Overview", icon: House, active: true, href: "/platform/subject-teacher" },
  { label: "My subjects", icon: Layers3 },
  { label: "My classes", icon: UsersRound },
  { label: "Timetable", icon: CalendarDays },
  { label: "Classwork", icon: BookOpen },
  { label: "Assessments", icon: ClipboardCheck, href: "#assessments" },
  { label: "Results", icon: BarChart3 },
  { label: "Messages", icon: BellRing },
  { label: "Spaces", icon: MessageCircle },
];

function Metric({ icon: Icon, label }: { icon: typeof UsersRound; label: string }) {
  return <article className="student-panel role-metric"><span className="panel-icon icon-lavender"><Icon /></span><div><p>{label}</p><strong>—</strong></div></article>;
}

export default function SubjectTeacherPage() {
  return <RoleDashboard role="Subject teacher" subtitle="Subject classes and teaching overview" nav={nav} switchLabel="Class teacher" switchHref="/platform/class-teacher">
    <div className="role-subject-top">
      <article className="student-panel role-panel role-today-classes">
        <div className="panel-heading"><span className="panel-icon icon-lavender"><CalendarDays /></span><div><h2>Today’s classes</h2><p>Your teaching timetable</p></div><a href="#timetable" className="panel-action">Timetable <ArrowRight /></a></div>
        <EmptyState>No classes scheduled.</EmptyState>
      </article>
      <div className="role-metrics-grid compact-metrics"><Metric icon={UsersRound} label="Students taught" /><Metric icon={Layers3} label="Classes" /><Metric icon={ClipboardCheck} label="To mark" /></div>
    </div>
    <div className="role-dashboard-grid subject-teacher-grid">
      <article className="student-panel role-panel role-subject-classes">
        <div className="panel-heading"><span className="panel-icon icon-lavender"><Layers3 /></span><div><h2>My subject classes</h2><p>Assigned classes and subject progress</p></div></div>
        <div className="role-table-wrap"><table className="role-table"><thead><tr><th>Class</th><th>Subject</th><th>Students</th><th>Recent result</th><th></th></tr></thead><tbody><tr><td colSpan={5}><EmptyState>No assigned classes available.</EmptyState></td></tr></tbody></table></div>
      </article>
      <article className="student-panel role-panel role-marking">
        <div className="panel-heading"><span className="panel-icon icon-lilac"><ClipboardCheck /></span><div><h2>Marking queue</h2><p>Submissions awaiting review</p></div></div>
        <EmptyState>No submissions to mark.</EmptyState>
        <a href="#marking" className="role-primary-action role-wide-action" id="marking">Review submissions <ArrowRight /></a>
      </article>
      <article className="student-panel role-panel role-assessments" id="assessments">
        <div className="panel-heading"><span className="panel-icon icon-lavender"><FileText /></span><div><h2>Assessments</h2><p>Create practice mocks and class tests</p></div><a href="#assessments" className="role-primary-action">＋ Create practice mock</a></div>
        <EmptyState>No assessments available.</EmptyState>
        <p className="role-guidance"><CheckSquare /> Class tests require year-head approval before publication.</p>
      </article>
      <article className="student-panel role-panel role-progress">
        <div className="panel-heading"><span className="panel-icon icon-lavender"><BarChart3 /></span><div><h2>Subject progress</h2><p>Results for your assigned classes</p></div></div>
        <div className="role-chart-placeholder"><BarChart3 /><span>Subject progress data will appear here.</span></div>
      </article>
    </div>
  </RoleDashboard>;
}
