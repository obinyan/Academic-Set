import type { Metadata } from "next";
import { ArrowRight, BarChart3, BellRing, BookOpen, CalendarDays, CheckSquare, ClipboardList, FileText, House, MessageCircle, UsersRound } from "lucide-react";
import { EmptyState, RoleDashboard } from "../_components/role-dashboard";

export const metadata: Metadata = { title: "Class teacher workspace | A-set", description: "Class teacher dashboard." };

const nav = [
  { label: "Overview", icon: House, active: true, href: "/platform/class-teacher" },
  { label: "My class", icon: UsersRound },
  { label: "Attendance", icon: CalendarDays },
  { label: "Classwork", icon: BookOpen },
  { label: "Spaces", icon: MessageCircle, href: "#class-space" },
  { label: "Assessments", icon: CheckSquare, href: "#assessments" },
  { label: "Messages", icon: BellRing },
  { label: "Reports", icon: BarChart3 },
];

function Metric({ icon: Icon, label }: { icon: typeof UsersRound; label: string }) {
  return <article className="student-panel role-metric"><span className="panel-icon icon-lavender"><Icon /></span><div><p>{label}</p><strong>—</strong></div></article>;
}

export default function ClassTeacherPage() {
  return <RoleDashboard role="Class teacher" subtitle="Class workspace and teaching overview" nav={nav} switchLabel="Subject teaching" switchHref="/platform/subject-teacher">
    <div className="role-metrics-grid"><Metric icon={UsersRound} label="Class students" /><Metric icon={CalendarDays} label="Present today" /><Metric icon={ClipboardList} label="Upcoming assessments" /></div>
    <div className="role-dashboard-grid class-teacher-grid">
      <article className="student-panel role-panel" id="attendance">
        <div className="panel-heading"><span className="panel-icon icon-lavender"><CalendarDays /></span><div><h2>Class attendance</h2><p>Attendance overview</p></div><a href="#attendance" className="panel-action">Attendance <ArrowRight /></a></div>
        <div className="role-split-content"><div className="role-chart-placeholder"><BarChart3 /><span>Attendance data will appear here.</span></div><div className="role-followup"><h3>Follow-ups</h3><EmptyState>No follow-ups available.</EmptyState></div></div>
      </article>
      <article className="student-panel role-panel" id="class-space">
        <div className="panel-heading"><span className="panel-icon icon-lilac"><UsersRound /></span><div><h2>Class space</h2><p>Teacher and student communication</p></div><a href="#class-space" className="panel-action">Open space <ArrowRight /></a></div>
        <EmptyState><MessageCircle />No class messages available.</EmptyState>
        <div className="role-space-composer"><input aria-label="Message" placeholder="Write a message" /><button aria-label="Send message"><ArrowRight /></button></div>
      </article>
      <article className="student-panel role-panel role-assessments" id="assessments">
        <div className="panel-heading"><span className="panel-icon icon-lavender"><FileText /></span><div><h2>Upcoming assessments</h2><p>Assessments for your assigned class</p></div><a href="#assessments" className="role-primary-action">＋ Create class mock</a></div>
        <EmptyState>No assessments available.</EmptyState>
        <p className="role-guidance"><CheckSquare /> Class tests require year-head approval before publication.</p>
      </article>
      <article className="student-panel role-panel role-roster">
        <div className="panel-heading"><span className="panel-icon icon-lavender"><UsersRound /></span><div><h2>Class roster</h2><p>Students in your assigned class</p></div></div>
        <EmptyState>No student records available.</EmptyState>
      </article>
    </div>
  </RoleDashboard>;
}
