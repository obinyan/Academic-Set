import type { Metadata } from "next";
import { Activity, AlertTriangle, BarChart3, BookOpen, CalendarCheck, CalendarDays, ChevronDown, ClipboardCheck, Clock, House, Layers3, MessageSquare, Settings2, UserPlus, UserRound, UsersRound, Wallet } from "lucide-react";
import { EmptyChart, EmptyState, PanelHead, RoleDashboard } from "../_components/role-dashboard";
import { navFor } from "../_components/workspaces";
import { FinanceValue } from "../_components/finance-tools";
import { AttendanceByGroup, AttendanceChart } from "../_components/attendance-tools";
import { ActivityFeed, Count, UpcomingList, YearRows } from "../_components/tools";
import { AdminManagement, AdminMetrics, InstitutionBadge } from "./admin-console";

export const metadata: Metadata = { title: "Admin workspace | A-set", description: "General admin dashboard." };


const attention = [
  { icon: ClipboardCheck, title: "School tests filed by subject teachers", sub: "Graded and non-graded tests to follow up", count: <Count of="school-tests" />, href: "/platform/admin/assessments" },
  { icon: BookOpen, title: "Exam papers in exam board review", sub: "Papers the exam board is reviewing", count: <Count of="exam-queue" />, href: "/platform/admin/assessments" },
  { icon: Wallet, title: "Payments to verify", sub: "Bank transfers waiting for confirmation", count: <FinanceValue of="pending" />, href: "/platform/admin/finance" },
  { icon: UserRound, title: "Student record requests", sub: "Requests waiting to be processed", count: "—", href: "/platform/admin/students" },
];

export default function AdminPage() {
  return <RoleDashboard
    role="General admin" roleKey="admin" greet
    subtitle="Here’s what’s happening across your institution today."
    badge={<InstitutionBadge />}
    searchPlaceholder="Search students, staff, classes, records…"
    headerActions={<>
      <a href="#access-codes" className="header-btn" title="Students join with your student access code"><UserPlus /> Add student</a>
      <a href="#staff" className="header-btn light"><UsersRound /> Add staff</a>
      <a href="/platform/admin/years-classes" className="header-btn light"><Layers3 /> Create year/class</a>
    </>}
    nav={navFor("admin")}>

    <AdminMetrics />

    <div className="design-grid admin-top">
      <article className="student-panel role-panel" id="attendance">
        <PanelHead icon={BarChart3} title="Attendance" sub="Institution-wide daily attendance"><span className="fake-select">This week <ChevronDown /></span></PanelHead>
        <div className="attendance-split">
          <AttendanceChart scope="institution" />
          <div className="by-year" id="years"><h3>Attendance by year group</h3><AttendanceByGroup by="year" /></div>
        </div>
      </article>
      <article className="student-panel role-panel">
        <PanelHead icon={CalendarDays} title="Today’s schedule" sub="Institution-wide events for today" />
        <EmptyState><Clock /> Nothing scheduled today.</EmptyState>
      </article>
    </div>

    <div className="design-grid three">
      <article className="student-panel role-panel">
        <PanelHead icon={Activity} title="Activity" sub="Recent updates across your institution" />
        <ActivityFeed />
      </article>
      <article className="student-panel role-panel">
        <PanelHead icon={AlertTriangle} title="Needs attention" sub="Requests and items to follow up" />
        <ul className="attention-list">{attention.map(({ icon: Icon, title, sub, count, href }) => <li key={title}><a href={href}><span className="panel-icon icon-lavender"><Icon /></span><span><b>{title}</b><small>{sub}</small></span><em>{count}</em></a></li>)}</ul>
      </article>
      <article className="student-panel role-panel">
        <PanelHead icon={CalendarDays} title="Upcoming calendar" sub="Key events in the coming weeks" />
        <UpcomingList view="all" empty="No upcoming events." />
      </article>
    </div>

    <h2 className="section-title">Access & people</h2>
    <AdminManagement />
  </RoleDashboard>;
}
