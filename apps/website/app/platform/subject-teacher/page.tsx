import type { Metadata } from "next";
import { ArrowRight, BarChart3, BellRing, BookOpen, CalendarDays, CheckSquare, ClipboardCheck, FileText, House, Layers3, MessageCircle, UsersRound } from "lucide-react";
import { EmptyState, Metric, RoleDashboard } from "../_components/role-dashboard";
import { navFor } from "../_components/workspaces";
import { TodayLessons } from "../_components/timetable-tools";
import { MyTeaching, PlacementCountValue } from "../_components/people-tools";
import { MarkingQueue, ResultsSummary, ToMarkCount } from "../_components/test-tools";
import { AssessmentTable, CreateAssessmentButton } from "../_components/tools";

export const metadata: Metadata = { title: "Subject teacher workspace | A-set", description: "Subject teacher dashboard." };



export default function SubjectTeacherPage() {
  return <RoleDashboard role="Subject teacher" subtitle="Subject classes and teaching overview" nav={navFor("subject-teacher")} roleKey="subject-teacher">
    <div className="role-subject-top">
      <article className="student-panel role-panel role-today-classes" id="timetable">
        <div className="panel-heading"><span className="panel-icon icon-lavender"><CalendarDays /></span><div><h2>Today’s classes</h2><p>Your teaching timetable for today</p></div><a href="/platform/subject-teacher/timetable" className="panel-action">Timetable <ArrowRight /></a></div>
        <TodayLessons scope="teacher" />
      </article>
      <div className="role-metrics-grid compact-metrics"><Metric icon={UsersRound} label="Students taught" value={<PlacementCountValue of="my-students" />} /><Metric icon={Layers3} label="Classes" value={<PlacementCountValue of="my-classes" />} /><Metric icon={ClipboardCheck} label="To mark" value={<ToMarkCount />} /></div>
    </div>
    <div className="role-dashboard-grid subject-teacher-grid">
      <article className="student-panel role-panel role-subject-classes" id="subject-classes">
        <div className="panel-heading"><span className="panel-icon icon-lavender"><Layers3 /></span><div><h2>My subject classes</h2><p>Assigned classes and subject progress</p></div><a href="/platform/subject-teacher/classes" className="panel-action">My classes <ArrowRight /></a></div>
        <MyTeaching />
      </article>
      <article className="student-panel role-panel role-marking" id="marking">
        <div className="panel-heading"><span className="panel-icon icon-lilac"><ClipboardCheck /></span><div><h2>Marking queue</h2><p>Submissions awaiting review</p></div></div>
        <MarkingQueue />
        <a href="/platform/subject-teacher/results" className="role-primary-action role-wide-action">All results <ArrowRight /></a>
      </article>
      <article className="student-panel role-panel role-assessments" id="assessments">
        <div className="panel-heading"><span className="panel-icon icon-lavender"><FileText /></span><div><h2>Assessments</h2><p>Your school tests and practice mocks</p></div><div className="panel-actions"><CreateAssessmentButton kind="mock" label="Practice mock" variant="link" /><CreateAssessmentButton kind="school-test" /></div></div>
        <AssessmentTable view="mine" empty="No assessments yet. Create a school test or a practice mock." />
        <p className="role-guidance"><CheckSquare /> School tests are marked graded or non-graded and filed with the exam board, year admin and school admin. Exams are set by the exam board.</p>
      </article>
      <article className="student-panel role-panel role-progress">
        <div className="panel-heading"><span className="panel-icon icon-lavender"><BarChart3 /></span><div><h2>Subject progress</h2><p>Results for your assigned classes</p></div><a href="/platform/subject-teacher/results" className="panel-action">Results <ArrowRight /></a></div>
        <ResultsSummary scope="mine" />
      </article>
    </div>
  </RoleDashboard>;
}
