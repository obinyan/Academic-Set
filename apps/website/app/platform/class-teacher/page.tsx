import type { Metadata } from "next";
import { ArrowRight, BarChart3, BellRing, BookOpen, CalendarDays, CheckSquare, ClipboardList, FileText, House, MessageCircle, UsersRound } from "lucide-react";
import { EmptyState, Metric, RoleDashboard } from "../_components/role-dashboard";
import { navFor } from "../_components/workspaces";
import { ClassSpace } from "../_components/group-tools";
import { MyClassLabel, MyClassRoster, PlacementCountValue } from "../_components/people-tools";
import { AttendanceChart, AttendanceFollowUps, AttendanceValue } from "../_components/attendance-tools";
import { Count, CreateAssessmentButton, UpcomingList } from "../_components/tools";

export const metadata: Metadata = { title: "Class teacher workspace | A-set", description: "Class teacher dashboard." };



export default function ClassTeacherPage() {
  return <RoleDashboard role="Class teacher" subtitle={<>Class workspace · <MyClassLabel /></>} nav={navFor("class-teacher")} roleKey="class-teacher">
    <div className="role-metrics-grid"><Metric icon={UsersRound} label="Class students" value={<PlacementCountValue of="my-class-students" />} /><Metric icon={CalendarDays} label="Present today" value={<AttendanceValue of="class-today" />} /><Metric icon={ClipboardList} label="Upcoming assessments" value={<Count of="class" />} /></div>
    <div className="role-dashboard-grid class-teacher-grid">
      <article className="student-panel role-panel" id="attendance">
        <div className="panel-heading"><span className="panel-icon icon-lavender"><CalendarDays /></span><div><h2>Class attendance</h2><p>Attendance overview</p></div><a href="/platform/class-teacher/attendance" className="panel-action">Take register <ArrowRight /></a></div>
        <div className="role-split-content"><AttendanceChart scope="class" /><div className="role-followup"><h3>Follow-ups</h3><AttendanceFollowUps /></div></div>
      </article>
      <article className="student-panel role-panel" id="class-space">
        <div className="panel-heading"><span className="panel-icon icon-lilac"><UsersRound /></span><div><h2>Class space</h2><p>Teacher and student communication</p></div><a href="/platform/class-teacher/spaces" className="panel-action">Open space <ArrowRight /></a></div>
        <ClassSpace as="teacher" />
      </article>
      <article className="student-panel role-panel role-assessments" id="assessments">
        <div className="panel-heading"><span className="panel-icon icon-lavender"><FileText /></span><div><h2>Upcoming assessments</h2><p>Assessments for your assigned class</p></div><CreateAssessmentButton kind="mock" label="Create class mock" /></div>
        <UpcomingList view="class" empty="No assessments coming up." />
        <p className="role-guidance"><CheckSquare /> Class teachers create mock tests. School tests come from subject teachers, and exams from the exam board.</p>
      </article>
      <article className="student-panel role-panel role-roster" id="roster">
        <div className="panel-heading"><span className="panel-icon icon-lavender"><UsersRound /></span><div><h2>Class roster</h2><p>Students in your assigned class</p></div><a href="/platform/class-teacher/my-class" className="panel-action">My class <ArrowRight /></a></div>
        <MyClassRoster compact />
      </article>
    </div>
  </RoleDashboard>;
}
