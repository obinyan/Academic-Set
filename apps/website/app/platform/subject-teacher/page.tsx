import type { Metadata } from "next";
import { ArrowRight, BarChart3, BellRing, BookOpen, CalendarDays, CheckSquare, ClipboardCheck, FileText, House, Layers3, MessageCircle, UsersRound } from "lucide-react";
import { EmptyState, Metric, RoleDashboard } from "../_components/role-dashboard";
import { navFor } from "../_components/workspaces";
import { AssessmentTable, CreateAssessmentButton } from "../_components/tools";

export const metadata: Metadata = { title: "Subject teacher workspace | A-set", description: "Subject teacher dashboard." };



export default function SubjectTeacherPage() {
  return <RoleDashboard role="Subject teacher" subtitle="Subject classes and teaching overview" nav={navFor("subject-teacher")} roleKey="subject-teacher">
    <div className="role-subject-top">
      <article className="student-panel role-panel role-today-classes" id="timetable">
        <div className="panel-heading"><span className="panel-icon icon-lavender"><CalendarDays /></span><div><h2>Today’s classes</h2><p>Your teaching timetable</p></div><a href="/platform/subject-teacher/timetable" className="panel-action">Timetable <ArrowRight /></a></div>
        <EmptyState>No classes scheduled.</EmptyState>
      </article>
      <div className="role-metrics-grid compact-metrics"><Metric icon={UsersRound} label="Students taught" /><Metric icon={Layers3} label="Classes" /><Metric icon={ClipboardCheck} label="To mark" /></div>
    </div>
    <div className="role-dashboard-grid subject-teacher-grid">
      <article className="student-panel role-panel role-subject-classes" id="subject-classes">
        <div className="panel-heading"><span className="panel-icon icon-lavender"><Layers3 /></span><div><h2>My subject classes</h2><p>Assigned classes and subject progress</p></div><a href="/platform/subject-teacher/classes" className="panel-action">My classes <ArrowRight /></a></div>
        <div className="role-table-wrap"><table className="role-table"><thead><tr><th>Class</th><th>Subject</th><th>Students</th><th>Recent result</th><th></th></tr></thead><tbody><tr><td colSpan={5}><EmptyState>No assigned classes available.</EmptyState></td></tr></tbody></table></div>
      </article>
      <article className="student-panel role-panel role-marking" id="marking">
        <div className="panel-heading"><span className="panel-icon icon-lilac"><ClipboardCheck /></span><div><h2>Marking queue</h2><p>Submissions awaiting review</p></div></div>
        <EmptyState>No submissions to mark.</EmptyState>
        <a href="/platform/subject-teacher/classwork" className="role-primary-action role-wide-action">Review submissions <ArrowRight /></a>
      </article>
      <article className="student-panel role-panel role-assessments" id="assessments">
        <div className="panel-heading"><span className="panel-icon icon-lavender"><FileText /></span><div><h2>Assessments</h2><p>Your school tests and practice mocks</p></div><div className="panel-actions"><CreateAssessmentButton kind="mock" label="Practice mock" variant="link" /><CreateAssessmentButton kind="school-test" /></div></div>
        <AssessmentTable view="mine" empty="No assessments yet. Create a school test or a practice mock." />
        <p className="role-guidance"><CheckSquare /> School tests are marked graded or non-graded and filed with the exam board, year admin and school admin. Exams are set by the exam board.</p>
      </article>
      <article className="student-panel role-panel role-progress">
        <div className="panel-heading"><span className="panel-icon icon-lavender"><BarChart3 /></span><div><h2>Subject progress</h2><p>Results for your assigned classes</p></div><a href="/platform/subject-teacher/results" className="panel-action">Results <ArrowRight /></a></div>
        <div className="role-chart-placeholder"><BarChart3 /><span>Subject progress data will appear here.</span></div>
      </article>
    </div>
  </RoleDashboard>;
}
