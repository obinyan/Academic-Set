import type { Metadata } from "next";
import { Activity, ArrowRight, BarChart3, BookOpen, CalendarCheck, CalendarDays, Check, ChevronDown, ClipboardCheck, GraduationCap, House, Layers3, MessageCircle, UserPlus, UsersRound } from "lucide-react";
import { EmptyChart, EmptyState, Metric, PanelHead, RoleDashboard } from "../_components/role-dashboard";
import { navFor } from "../_components/workspaces";
import { PlacementCountValue } from "../_components/people-tools";
import { AttendanceChart, AttendanceValue } from "../_components/attendance-tools";
import { ActivityFeed, Count, UpcomingList } from "../_components/tools";
import { SelectedYearText, YearSelect } from "../_components/session";

export const metadata: Metadata = { title: "Year admin workspace | A-set", description: "Year admin dashboard." };


const coordination = [
  "Subject teaching across the year",
  "Year coordination & student support",
  "Practice mock coordination with class teachers",
  "Assessment and result monitoring",
];

export default function YearAdminPage() {
  return <RoleDashboard
    role="Year admin" roleKey="year-admin" greet
    subtitle={<><SelectedYearText /> • Year overview</>}
    badge={<><small>Year Head Workspace</small><YearSelect /></>}
    searchPlaceholder="Search students, staff, classes…"
    nav={navFor("year-admin")}>

    <div className="role-metrics-grid four">
      <Metric icon={UsersRound} label="Students" value={<PlacementCountValue of="year-students" />} />
      <Metric icon={UsersRound} label="Staff" value={<PlacementCountValue of="year-staff" />} />
      <Metric icon={CalendarCheck} label="Attendance" value={<AttendanceValue of="year-week" />} />
      <Metric icon={ClipboardCheck} label="Tests & exams" value={<Count of="year" />} />
    </div>

    <div className="design-grid year-grid">
      <article className="student-panel role-panel" id="attendance">
        <PanelHead icon={CalendarDays} title="Year attendance" sub="Weekly attendance by class"><span className="fake-select">This week <ChevronDown /></span></PanelHead>
        <AttendanceChart scope="year" />
      </article>

      <article className="student-panel role-panel" id="assessments">
        <PanelHead icon={ClipboardCheck} title="Tests & exams" sub="School tests and exams in your year"><a href="/platform/year-admin/assessments" className="panel-action">View all <ArrowRight /></a></PanelHead>
        <UpcomingList view="year" empty="No school tests or exams for this year yet." limit={4} />
        <p className="role-guidance"><Check /> You can follow every test and exam here. Subject teachers set school tests; the exam board sets exams.</p>
      </article>

      <article className="student-panel role-panel" id="year-staff">
        <PanelHead icon={UsersRound} title="Year staff" />
        <div className="mini-stats">
          <div><GraduationCap /><span>Teaching staff<b><PlacementCountValue of="year-staff" /></b></span></div>
          <div><Layers3 /><span>Classes<b><PlacementCountValue of="year-classes" /></b></span></div>
        </div>
        <h3 className="list-title"><ClipboardCheck /> Assignments & coordination</h3>
        <ul className="check-list">{coordination.map((c) => <li key={c}><Check />{c}</li>)}</ul>
        <a href="/platform/year-admin/staff" className="soft-button">View staff & assignments <ArrowRight /></a>
      </article>
    </div>

    <div className="design-grid two-wide">
      <article className="student-panel role-panel">
        <PanelHead icon={Activity} title="Year activity" sub="Key coordination updates and actions" />
        <ActivityFeed view="year" />
      </article>
      <article className="student-panel role-panel" id="calendar">
        <PanelHead icon={CalendarDays} title="Upcoming year calendar" sub="Key events and assessments"><a href="/platform/year-admin/calendar" className="panel-action">View calendar <ArrowRight /></a></PanelHead>
        <UpcomingList view="year" empty="No upcoming events." />
      </article>
    </div>
  </RoleDashboard>;
}
