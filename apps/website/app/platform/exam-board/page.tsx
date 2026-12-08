import type { Metadata } from "next";
import { ArrowRight, BarChart3, BellRing, CalendarDays, CheckSquare, ClipboardCheck, FileCheck2, FileText, House, Megaphone, ShieldCheck } from "lucide-react";
import { EmptyState, Metric, RoleDashboard } from "../_components/role-dashboard";

export const metadata: Metadata = { title: "Exam board workspace | A-set", description: "Exam board dashboard." };

const nav = [
  { label: "Overview", icon: House, active: true, href: "/platform/exam-board" },
  { label: "Approvals", icon: ClipboardCheck, href: "#approvals" },
  { label: "Exam timetable", icon: CalendarDays, href: "#timetable" },
  { label: "Tests & exams", icon: FileText, href: "#exams" },
  { label: "Results", icon: BarChart3, href: "#results" },
  { label: "Announcements", icon: Megaphone },
  { label: "Messages", icon: BellRing },
];

export default function ExamBoardPage() {
  return <RoleDashboard role="Exam board" roleKey="exam-board" eyebrow="EXAM BOARD WORKSPACE" subtitle="Approve, run and publish every graded test and exam" nav={nav}>
    <div className="role-metrics-grid"><Metric icon={ClipboardCheck} label="Awaiting approval" /><Metric icon={CalendarDays} label="Scheduled this term" /><Metric icon={FileCheck2} label="Results to publish" /></div>
    <div className="role-dashboard-grid admin-grid">
      <article className="student-panel role-panel admin-wide" id="approvals">
        <div className="panel-heading"><span className="panel-icon icon-lavender"><ClipboardCheck /></span><div><h2>Approval queue</h2><p>Graded tests and exams submitted by teachers</p></div></div>
        <div className="role-table-wrap"><table className="role-table"><thead><tr><th>Title</th><th>Type</th><th>Class / year</th><th>Submitted by</th><th>Date</th><th></th></tr></thead><tbody><tr><td colSpan={6}><EmptyState>Nothing waiting for approval.</EmptyState></td></tr></tbody></table></div>
        <p className="role-guidance"><ShieldCheck /> Only graded tests and exams that affect promotion or position come here. Mock tests don’t need approval.</p>
      </article>
      <article className="student-panel role-panel" id="timetable">
        <div className="panel-heading"><span className="panel-icon icon-lilac"><CalendarDays /></span><div><h2>Exam timetable</h2><p>Upcoming tests and exams</p></div><a href="#exams" className="role-primary-action">＋ Schedule exam</a></div>
        <EmptyState>No exams scheduled.</EmptyState>
      </article>
      <article className="student-panel role-panel" id="exams">
        <div className="panel-heading"><span className="panel-icon icon-lavender"><FileText /></span><div><h2>Tests & exams</h2><p>Set by the board or approved from teachers</p></div><a href="#exams" className="panel-action">All <ArrowRight /></a></div>
        <EmptyState>No tests or exams yet.</EmptyState>
      </article>
      <article className="student-panel role-panel admin-wide" id="results">
        <div className="panel-heading"><span className="panel-icon icon-lavender"><BarChart3 /></span><div><h2>Results</h2><p>Review marks and publish to students</p></div></div>
        <EmptyState>No results waiting to be published.</EmptyState>
        <p className="role-guidance"><CheckSquare /> Students only see a graded result after the exam board publishes it.</p>
      </article>
    </div>
  </RoleDashboard>;
}
