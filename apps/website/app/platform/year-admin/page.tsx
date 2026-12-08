import type { Metadata } from "next";
import { ArrowRight, BarChart3, BellRing, CalendarDays, CheckSquare, ClipboardList, House, Layers3, MessageCircle, UserRoundCheck, UsersRound } from "lucide-react";
import { EmptyState, Metric, RoleDashboard } from "../_components/role-dashboard";

export const metadata: Metadata = { title: "Year admin workspace | A-set", description: "Year admin dashboard." };

const nav = [
  { label: "Overview", icon: House, active: true, href: "/platform/year-admin" },
  { label: "Classes", icon: Layers3, href: "#classes" },
  { label: "Students", icon: UsersRound, href: "#students" },
  { label: "Teachers", icon: UserRoundCheck, href: "#teachers" },
  { label: "Attendance", icon: CalendarDays, href: "#attendance" },
  { label: "Results", icon: BarChart3 },
  { label: "Messages", icon: BellRing },
  { label: "Spaces", icon: MessageCircle },
];

export default function YearAdminPage() {
  return <RoleDashboard role="Year admin" roleKey="year-admin" eyebrow="YEAR ADMIN WORKSPACE" subtitle="Classes, students and teachers in your year group" nav={nav}>
    <div className="role-metrics-grid"><Metric icon={Layers3} label="Classes in year" /><Metric icon={UsersRound} label="Students in year" /><Metric icon={CalendarDays} label="Attendance this week" /></div>
    <div className="role-dashboard-grid admin-grid">
      <article className="student-panel role-panel" id="classes">
        <div className="panel-heading"><span className="panel-icon icon-lavender"><Layers3 /></span><div><h2>Classes</h2><p>Classes and class teachers in your year</p></div></div>
        <div className="role-table-wrap"><table className="role-table"><thead><tr><th>Class</th><th>Class teacher</th><th>Students</th><th>Attendance</th></tr></thead><tbody><tr><td colSpan={4}><EmptyState>No classes assigned to your year yet.</EmptyState></td></tr></tbody></table></div>
      </article>
      <article className="student-panel role-panel" id="attendance">
        <div className="panel-heading"><span className="panel-icon icon-lilac"><CalendarDays /></span><div><h2>Attendance overview</h2><p>Across all classes in your year</p></div><a href="#attendance" className="panel-action">Details <ArrowRight /></a></div>
        <div className="role-chart-placeholder"><BarChart3 /><span>Attendance data will appear here.</span></div>
      </article>
      <article className="student-panel role-panel" id="students">
        <div className="panel-heading"><span className="panel-icon icon-lavender"><UsersRound /></span><div><h2>Students needing attention</h2><p>Low attendance or falling results</p></div></div>
        <EmptyState>No follow-ups right now.</EmptyState>
      </article>
      <article className="student-panel role-panel" id="teachers">
        <div className="panel-heading"><span className="panel-icon icon-lavender"><ClipboardList /></span><div><h2>Teachers in your year</h2><p>Class and subject teachers</p></div></div>
        <EmptyState>No teachers assigned yet.</EmptyState>
        <p className="role-guidance"><CheckSquare /> Graded tests and exams are approved by the exam board.</p>
      </article>
    </div>
  </RoleDashboard>;
}
