import type { Metadata } from "next";
import { ArrowRight, BarChart3, BellRing, BookOpen, CalendarDays, CheckSquare, ClipboardList, FileText, House, MessageCircle, UsersRound } from "lucide-react";
import { EmptyState, Metric, RoleDashboard } from "../_components/role-dashboard";
import { navFor } from "../_components/workspaces";
import { Count, CreateAssessmentButton, SpaceChat, UpcomingList } from "../_components/tools";

export const metadata: Metadata = { title: "Class teacher workspace | A-set", description: "Class teacher dashboard." };



export default function ClassTeacherPage() {
  return <RoleDashboard role="Class teacher" subtitle="Class workspace and teaching overview" nav={navFor("class-teacher")} roleKey="class-teacher">
    <div className="role-metrics-grid"><Metric icon={UsersRound} label="Class students" /><Metric icon={CalendarDays} label="Present today" /><Metric icon={ClipboardList} label="Upcoming assessments" value={<Count of="class" />} /></div>
    <div className="role-dashboard-grid class-teacher-grid">
      <article className="student-panel role-panel" id="attendance">
        <div className="panel-heading"><span className="panel-icon icon-lavender"><CalendarDays /></span><div><h2>Class attendance</h2><p>Attendance overview</p></div><a href="/platform/class-teacher/attendance" className="panel-action">Attendance <ArrowRight /></a></div>
        <div className="role-split-content"><div className="role-chart-placeholder"><BarChart3 /><span>Attendance data will appear here.</span></div><div className="role-followup"><h3>Follow-ups</h3><EmptyState>No follow-ups available.</EmptyState></div></div>
      </article>
      <article className="student-panel role-panel" id="class-space">
        <div className="panel-heading"><span className="panel-icon icon-lilac"><UsersRound /></span><div><h2>Class space</h2><p>Teacher and student communication</p></div><a href="/platform/class-teacher/spaces" className="panel-action">Open space <ArrowRight /></a></div>
        <SpaceChat space="class-space" empty="No class messages yet." />
      </article>
      <article className="student-panel role-panel role-assessments" id="assessments">
        <div className="panel-heading"><span className="panel-icon icon-lavender"><FileText /></span><div><h2>Upcoming assessments</h2><p>Assessments for your assigned class</p></div><CreateAssessmentButton kind="mock" label="Create class mock" /></div>
        <UpcomingList view="class" empty="No assessments coming up." />
        <p className="role-guidance"><CheckSquare /> Class teachers create mock tests. School tests come from subject teachers, and exams from the exam board.</p>
      </article>
      <article className="student-panel role-panel role-roster" id="roster">
        <div className="panel-heading"><span className="panel-icon icon-lavender"><UsersRound /></span><div><h2>Class roster</h2><p>Students in your assigned class</p></div><a href="/platform/class-teacher/my-class" className="panel-action">My class <ArrowRight /></a></div>
        <EmptyState>No student records available.</EmptyState>
      </article>
    </div>
  </RoleDashboard>;
}
