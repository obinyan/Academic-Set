import type { Metadata } from "next";
import { HeartHandshake, Activity, AlertTriangle, BarChart3, BookOpen, CalendarCheck, CalendarDays, ChevronDown, ClipboardCheck, Clock, House, Layers3, MessageSquare, Settings2, UserPlus, UserRound, UsersRound, Wallet } from "lucide-react";
import { EmptyChart, EmptyState, PanelHead, RoleDashboard } from "../_components/role-dashboard";
import { navFor } from "../_components/workspaces";
import { FinanceValue } from "../_components/finance-tools";
import { AttendancePanel } from "../_components/attendance-tools";
import { OpenRequestCount, TodaySchedule } from "../_components/extra-tools";
import { GuardianRequestCount } from "../_components/guardian-tools";
import { ActivityFeed, Count, UpcomingList, YearRows } from "../_components/tools";
import { AdminManagement, AdminMetrics, InstitutionBadge } from "./admin-console";

export const metadata: Metadata = { title: "Admin workspace | A-set", description: "General admin dashboard." };


const attention = [
  { icon: ClipboardCheck, title: "School tests filed by subject teachers", sub: "Graded and non-graded tests to follow up", count: <Count of="school-tests" />, href: "/platform/admin/assessments" },
  { icon: BookOpen, title: "Exam papers in exam board review", sub: "Papers the exam board is reviewing", count: <Count of="exam-queue" />, href: "/platform/admin/assessments" },
  { icon: Wallet, title: "Payments to verify", sub: "Bank transfers waiting for confirmation", count: <FinanceValue of="pending" />, href: "/platform/admin/finance" },
  { icon: HeartHandshake, title: "Guardian link requests", sub: "Students asking for a parent/guardian link", count: <GuardianRequestCount />, href: "/platform/admin/guardians" },
  { icon: UserRound, title: "Student record requests", sub: "Requests waiting to be processed", count: <OpenRequestCount />, href: "/platform/admin/students#record-requests" },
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
        <AttendancePanel scope="institution" byYear title="Attendance" sub="Institution-wide daily attendance" />
      </article>
      <article className="student-panel role-panel">
        <PanelHead icon={CalendarDays} title="Today’s schedule" sub="Institution-wide events for today"><a href="/platform/admin/calendar" className="panel-action">Calendar</a></PanelHead>
        <TodaySchedule />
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
