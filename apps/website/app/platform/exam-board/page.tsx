import type { Metadata } from "next";
import { AlertTriangle, ArrowRight, BarChart3, CalendarDays, ChevronRight, ClipboardList, FileText, Flag, House, Info, Layers3, Monitor, PencilLine, Radio, UsersRound } from "lucide-react";
import { EmptyTable, Metric, PanelHead, RoleDashboard } from "../_components/role-dashboard";
import { navFor } from "../_components/workspaces";
import { IncidentsTable, LiveExams, LiveValue } from "../_components/live-tools";
import { AssessmentTable, Count, CreateAssessmentButton } from "../_components/tools";

export const metadata: Metadata = { title: "Exam board workspace | A-set", description: "Exam board dashboard." };


export default function ExamBoardPage() {
  return <RoleDashboard
    role="Exam board" roleKey="exam-board" greet
    subtitle="Examinations • Institution-wide operations"
    badge={<><b>Exam Administrator</b><small>Exam Body Workspace</small></>}
    searchPlaceholder="Search exams, papers, candidates…"
    nav={navFor("exam-board")}>

    <div className="role-metrics-grid four">
      <Metric icon={CalendarDays} label="Confirmed exams" value={<Count of="exam-calendar" />} />
      <Metric icon={UsersRound} label="Candidates" value={<Count of="students" />} />
      <Metric icon={FileText} label="Papers awaiting review" value={<Count of="exam-queue" />} />
      <Metric icon={Radio} label="Live exams" value={<LiveValue of="live" />} />
    </div>

    <div className="design-grid two-wide">
      <article className="student-panel role-panel" id="calendar">
        <PanelHead icon={CalendarDays} title="Exam calendar" sub="Next formal exams">
          <div className="panel-actions"><a href="/platform/exam-board/calendar" className="panel-action">View full calendar <ArrowRight /></a><CreateAssessmentButton kind="exam" /></div>
        </PanelHead>
        <AssessmentTable view="exam-calendar" empty="No exams scheduled." />
      </article>
      <article className="student-panel role-panel" id="papers">
        <PanelHead icon={Layers3} title="Approval queue" sub="Exam papers awaiting exam board review"><a href="/platform/exam-board/papers" className="panel-action">Review all <ArrowRight /></a></PanelHead>
        <AssessmentTable view="exam-queue" empty="No papers awaiting review." />
      </article>
    </div>

    <div className="design-grid exam-grid">
      <article className="student-panel role-panel" id="live">
        <PanelHead icon={Radio} title="Live monitoring" sub="Active formal exam session" />
        <LiveExams compact />
        <div className="mini-stats">
          <div><UsersRound /><span>Candidates in progress<b><LiveValue of="connected" /></b></span></div>
          <div><AlertTriangle /><span>Open incidents<b><LiveValue of="flags" /></b></span></div>
        </div>
        <a href="/platform/exam-board/live" className="role-primary-action wide"><Monitor /> Open monitoring <ArrowRight /></a>
      </article>
      <article className="student-panel role-panel" id="incidents">
        <PanelHead icon={AlertTriangle} title="Recent incidents" sub="Session events for review and follow-up"><a href="/platform/exam-board/incidents" className="panel-action">View all <ArrowRight /></a></PanelHead>
        <IncidentsTable limit={4} />
      </article>
      <article className="student-panel role-panel" id="results">
        <PanelHead icon={BarChart3} title="Marking & results" sub="Marking windows and result release" />
        <a href="/platform/exam-board/results" className="link-tile"><PencilLine /><span><b>— marking windows</b><small>Active or scheduled</small></span><ChevronRight /></a>
        <a href="/platform/exam-board/results" className="link-tile"><Flag /><span><b>— result releases</b><small>Awaiting board decision</small></span><ChevronRight /></a>
      </article>
    </div>

    <article className="student-panel role-panel" id="tests">
      <PanelHead icon={ClipboardList} title="School tests" sub="Tests set by subject teachers, for monitoring"><a href="/platform/exam-board/school-tests" className="panel-action">View all <ArrowRight /></a></PanelHead>
      <AssessmentTable view="school-tests" empty="No school tests filed yet." />
    </article>

    <div className="policy-bar"><Info /><p><b>Policy:</b> School exams are created and approved by the exam board only. Subject teachers create school tests (graded or non-graded) and file them with the exam board, year admin and school admin. Anyone can create a mock test. Interruptions during live exams (focus lost, reconnects, submission issues) are logged here for review.</p></div>
  </RoleDashboard>;
}
