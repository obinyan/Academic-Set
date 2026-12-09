// Navigation and section pages for every workspace.
// Each sidebar item has a slug; /platform/<workspace>/<slug> renders the section defined here.
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import {
  AlertTriangle, BarChart3, BellRing, BookOpen, CalendarCheck, CalendarDays, CircleHelp, ClipboardCheck, ClipboardList, FileText, FolderOpen,
  HeartHandshake, House, KeyRound, Megaphone, Layers3, MessageCircle, MessageSquare, Monitor, PencilLine, Radio, Settings2, ShieldCheck, SquareCheck, UserPlus, UserRound, UsersRound, Wallet,
} from "lucide-react";
import type { Role } from "@/lib/demo-store";
import { AssessmentTable, Count, CreateAssessmentButton, InstitutionSettings, PeopleList, ProfileSettings, SpaceChat, SubjectsTool, UpcomingList, YearRows, YearsClassesTool } from "./tools";
import { EmptyChart, EmptyState, EmptyTable } from "./role-dashboard";
import { MyClassRoster, MySubjects, PlacementCountValue, MyTeaching, StudentPlacementLabel, YearClasses, YearStudents, YearTeachers } from "./people-tools";
import { AttendanceByGroup, AttendanceChart, AttendanceFollowUps, AttendanceValue, Register, StudentAttendance } from "./attendance-tools";
import { MarkingQueue, MyResults, ResultsSummary, ToMarkCount } from "./test-tools";
import { TimetableEditor, TimetableView } from "./timetable-tools";
import { DueWorkCount, MyAssignments, NewTaskButton, TeacherTasks, WorkToReturnCount } from "./classwork-tools";
import { FeeItemsTool, FinanceValue, MyFees, PaymentsTable, StudentBalances } from "./finance-tools";
import { IncidentsTable, LiveExams, LiveValue } from "./live-tools";
import { AssessmentSummaryReport, AttendanceReport, FinanceReport, IncidentsReport, ReportCard, ResultsReport, StaffReport } from "./report-tools";
import { DirectMessages } from "./message-tools";
import { ClassResources, MySharedResources, ShareResourceButton, StudyNotes } from "./resource-tools";
import { PlanSettings } from "./plan-tools";
import { AdminRecordRequests, EventsManager, StudentRecordRequests } from "./extra-tools";
import { ImportButton } from "./import-tools";
import { AddChild, ChildAttendance, ChildFees, ChildReport, ChildResults, ChildSwitcher, GuardianLinksTable, GuardianRequestYearsSetting, GuardianRequests, GuardianRequestCount, MyChildren, NewGuardianLinkButton, NoticeBoard, StudentGuardians } from "./guardian-tools";
import { ActiveGroupCount, AssignProjectButton, ClassPresidentPicker, ClassSpace, GroupList, GroupsOversight, StartStudyGroupButton, StudentSpacesOversight, StudentsSpace, TeacherProjects, YearSpace, YearSpaceMonitor } from "./group-tools";

export type NavDef = { label: string; icon: LucideIcon; slug?: string; tag?: string };
export type Block = { id?: string; title: string; sub?: string; icon: LucideIcon; wide?: boolean; action?: ReactNode; body: ReactNode };
export type Section = { title: string; subtitle: string; metrics?: { icon: LucideIcon; label: string; value?: ReactNode }[]; blocks: Block[]; note?: ReactNode; headerAction?: ReactNode };
export type Workspace = { label: string; nav: NavDef[]; sections: Record<string, Section> };

const empty = (text: string) => <EmptyState>{text}</EmptyState>;
const notices = (canPost: boolean): Section => ({ title: "Notice board", subtitle: canPost ? "Post and read school notices" : "School notices", blocks: [{ title: "Notices", icon: Megaphone, wide: true, body: <NoticeBoard canPost={canPost} /> }] });
const profile: Section = { title: "Profile & password", subtitle: "Your account details", blocks: [{ title: "Your account", icon: UserRound, wide: true, body: <ProfileSettings /> }] };

export const WORKSPACES: Record<Role, Workspace> = {
  // ---------------- General admin ----------------
  admin: {
    label: "General admin",
    nav: [
      { label: "Overview", icon: House },
      { label: "Students", icon: UsersRound, slug: "students" },
      { label: "Staff", icon: UserRound, slug: "staff" },
      { label: "Years & classes", icon: Layers3, slug: "years-classes" },
      { label: "Academics", icon: BookOpen, slug: "academics" },
      { label: "Attendance", icon: CalendarCheck, slug: "attendance" },
      { label: "Calendar", icon: CalendarDays, slug: "calendar" },
      { label: "Finance", icon: Wallet, slug: "finance" },
      { label: "Assessments", icon: ClipboardCheck, slug: "assessments" },
      { label: "Reports", icon: BarChart3, slug: "reports" },
      { label: "Guardians", icon: HeartHandshake, slug: "guardians" },
      { label: "Notice board", icon: Megaphone, slug: "notices" },
      { label: "Messages", icon: MessageSquare, slug: "messages" },
      { label: "Settings", icon: Settings2, slug: "settings" },
    ],
    sections: {
      students: {
        title: "Students", subtitle: "Everyone who joined with your student access code",
        metrics: [{ icon: UsersRound, label: "Students", value: <Count of="students" /> }, { icon: Layers3, label: "Classes", value: <Count of="classes" /> }],
        headerAction: <><a className="header-btn" href="/platform/admin#access-codes"><KeyRound /> Student access code</a><ImportButton who="students" /></>,
        blocks: [{ id: "record-requests", title: "Student record requests", sub: "Corrections students have asked for. Approving a name correction updates the record.", icon: ClipboardCheck, wide: true, body: <AdminRecordRequests /> }, { title: "All students", icon: UsersRound, wide: true, body: <PeopleList filter="students" manage empty="No students yet. Share your student access code so they can sign up." /> }, { title: "Groups (oversight)", sub: "Study groups and group projects. You can open any group to review it.", icon: ShieldCheck, wide: true, body: <GroupsOversight /> }, { title: "Students’ spaces (oversight)", sub: "Each class’s students-only space. You can review and remove messages.", icon: ShieldCheck, wide: true, body: <StudentSpacesOversight /> }],
      },
      staff: {
        title: "Staff", subtitle: "Teachers, year admins and exam board members",
        metrics: [{ icon: UserRound, label: "Staff", value: <Count of="staff" /> }, { icon: UsersRound, label: "Teachers", value: <Count of="teachers" /> }],
        headerAction: <><a className="header-btn" href="/platform/admin#staff"><UserPlus /> Create staff account</a><ImportButton who="staff" /></>,
        blocks: [{ title: "All staff", sub: "Reset a password or remove an account", icon: ShieldCheck, wide: true, body: <PeopleList filter="staff" manage empty="No staff yet." /> }],
      },
      "years-classes": {
        title: "Years & classes", subtitle: "Set up the years (or levels) and classes in your institution",
        metrics: [{ icon: Layers3, label: "Years", value: <Count of="years" /> }, { icon: UsersRound, label: "Classes", value: <Count of="classes" /> }],
        blocks: [{ title: "Years and classes", sub: "Use “Manage” on a class to place students and assign its class teacher and subject teachers", icon: Layers3, wide: true, body: <YearsClassesTool /> }],
      },
      academics: {
        title: "Academics", subtitle: "Subjects and curriculum",
        metrics: [{ icon: BookOpen, label: "Subjects", value: <Count of="subjects" /> }],
        blocks: [
          { title: "Subjects", sub: "Teachers pick from these when creating tests", icon: BookOpen, wide: true, body: <SubjectsTool /> },
          { title: "Timetables", sub: "Build each class’s week. Clashes for a class or a teacher are blocked.", icon: CalendarDays, wide: true, body: <TimetableEditor scope="admin" /> },
        ],
      },
      calendar: {
        title: "Calendar", subtitle: "School events, tests and exams",
        blocks: [{ title: "Events", sub: "Add events for everyone, staff only, or one year group", icon: CalendarDays, wide: true, body: <EventsManager scope="admin" /> }, { title: "Coming up", sub: "Events, tests and exams together", icon: CalendarCheck, wide: true, body: <UpcomingList view="all" limit={20} empty="Nothing coming up." /> }],
      },
      attendance: {
        title: "Attendance", subtitle: "Institution-wide attendance",
        metrics: [{ icon: CalendarCheck, label: "Attendance (last 5 school days)", value: <AttendanceValue of="institution-week" /> }],
        blocks: [
          { title: "Daily attendance", sub: "Last 5 school days", icon: BarChart3, body: <AttendanceChart scope="institution" /> },
          { title: "By year group", icon: Layers3, body: <AttendanceByGroup by="year" /> },
        ],
      },
      finance: {
        title: "Finance", subtitle: "Fees, balances and payment records. Payments are made outside A-set and recorded here.",
        metrics: [{ icon: Wallet, label: "Fees collected (verified)", value: <FinanceValue of="collected" /> }, { icon: AlertTriangle, label: "Outstanding", value: <FinanceValue of="outstanding" /> }, { icon: FileText, label: "Payments to verify", value: <FinanceValue of="pending" /> }],
        blocks: [
          { title: "Fees", sub: "What students are billed", icon: Wallet, wide: true, body: <FeeItemsTool /> },
          { title: "Student balances", sub: "Record a payment once the student has paid outside A-set", icon: UsersRound, wide: true, body: <StudentBalances /> },
          { title: "Payment records", sub: "Verify transfers and cheques once the money arrives or clears", icon: FileText, wide: true, body: <PaymentsTable /> },
        ],
      },
      assessments: {
        title: "Assessments", subtitle: "Monitor every school test and exam",
        metrics: [{ icon: ClipboardList, label: "School tests", value: <Count of="school-tests" /> }, { icon: CalendarDays, label: "Confirmed exams", value: <Count of="exam-calendar" /> }, { icon: ClipboardCheck, label: "Exams in review", value: <Count of="exam-queue" /> }],
        blocks: [{ title: "Tests & exams", icon: ClipboardCheck, wide: true, body: <AssessmentTable view="all" empty="No school tests or exams yet." /> }, { title: "Results", sub: "Submissions, averages and whether results are published", icon: BarChart3, wide: true, body: <ResultsSummary scope="all" /> }],
        note: "Subject teachers create school tests (graded or non-graded). The exam board creates and approves exams. Mock tests are private practice and aren’t listed here.",
      },
      reports: {
        title: "Reports", subtitle: "Print or download any report (CSV opens in Excel or Google Sheets)",
        blocks: [
          { title: "Attendance report", icon: CalendarCheck, wide: true, body: <AttendanceReport scope="institution" /> },
          { title: "Assessment summary", sub: "Every school test and confirmed exam", icon: ClipboardCheck, wide: true, body: <AssessmentSummaryReport scope="all" /> },
          { title: "Results report", sub: "Published results, averaged per student and subject", icon: BarChart3, wide: true, body: <ResultsReport scope="institution" /> },
          { title: "Student report card", icon: FileText, wide: true, body: <ReportCard pick="institution" /> },
          { title: "Staff report", icon: ShieldCheck, wide: true, body: <StaffReport /> },
          { title: "Finance report", icon: Wallet, wide: true, body: <FinanceReport /> },
        ],
      },
      messages: { title: "Messages", subtitle: "Direct messages and the staff room", blocks: [{ title: "Direct messages", sub: "One-to-one conversations", icon: MessageSquare, wide: true, body: <DirectMessages /> }, { title: "Staff room", sub: "All staff can read and post here", icon: MessageCircle, wide: true, body: <SpaceChat space="staff-room" /> }] },
      guardians: {
        title: "Parents & guardians", subtitle: "Who can see which student’s information", headerAction: <NewGuardianLinkButton />,
        metrics: [{ icon: HeartHandshake, label: "Requests waiting", value: <GuardianRequestCount /> }],
        blocks: [
          { title: "Requests from students", sub: "Older students can ask for a guardian link. You approve and choose what the guardian sees.", icon: ClipboardCheck, wide: true, body: <GuardianRequests /> },
          { title: "Guardian links", sub: "Change what a guardian sees, suspend, or remove access", icon: HeartHandshake, wide: true, body: <GuardianLinksTable /> },
          { title: "Who can request a link", icon: Settings2, wide: true, body: <GuardianRequestYearsSetting /> },
        ],
        note: "Only you create or approve guardian links. Guardians only see what you share, for the students they are linked to, and can message you and that student’s teachers.",
      },
      settings: {
        title: "Settings", subtitle: "Institution and account settings",
        blocks: [
          { title: "Plan & licence", sub: "Standard or Licensed", icon: KeyRound, wide: true, body: <PlanSettings /> },
          { title: "Institution", icon: Settings2, body: <InstitutionSettings /> },
          { title: "Access codes", icon: KeyRound, body: <><p className="muted-text">Copy, replace or turn off your teacher and student access codes.</p><a className="soft-button" href="/platform/admin#access-codes">Manage access codes</a></> },
          { title: "Your account", icon: UserRound, wide: true, body: <ProfileSettings /> },
        ],
      },
      notices: notices(true),
      profile,
    },
  },

  // ---------------- Year admin ----------------
  "year-admin": {
    label: "Year admin",
    nav: [
      { label: "Overview", icon: House },
      { label: "Year students", icon: UsersRound, slug: "students" },
      { label: "Staff & assignments", icon: UserPlus, slug: "staff" },
      { label: "Attendance", icon: CalendarCheck, slug: "attendance" },
      { label: "Academics", icon: BookOpen, slug: "academics" },
      { label: "Assessments", icon: ClipboardCheck, slug: "assessments" },
      { label: "Calendar", icon: CalendarDays, slug: "calendar" },
      { label: "Notice board", icon: Megaphone, slug: "notices" },
      { label: "Messages", icon: MessageCircle, slug: "messages" },
      { label: "Reports", icon: BarChart3, slug: "reports" },
      { label: "Spaces", icon: Layers3, slug: "spaces" },
    ],
    sections: {
      students: { title: "Year students", subtitle: "Students placed in your year", blocks: [{ title: "Students", icon: UsersRound, wide: true, body: <YearStudents /> }] },
      staff: { title: "Staff & assignments", subtitle: "Classes and teachers in your year", blocks: [{ title: "Classes", icon: Layers3, wide: true, body: <YearClasses /> }, { title: "Teachers", icon: UsersRound, wide: true, body: <YearTeachers /> }] },
      attendance: { title: "Attendance", subtitle: "Attendance across your year", metrics: [{ icon: CalendarCheck, label: "Year attendance (last 5 school days)", value: <AttendanceValue of="year-week" /> }], blocks: [{ title: "Attendance by class", sub: "Last 5 school days", icon: CalendarDays, body: <AttendanceChart scope="year" /> }, { title: "Class rates", icon: Layers3, body: <AttendanceByGroup by="class" /> }] },
      academics: { title: "Academics", subtitle: "Timetables, subjects and results", blocks: [{ title: "Timetables", sub: "Edit timetables for classes in your year", icon: CalendarDays, wide: true, body: <TimetableEditor scope="year-admin" /> }, { title: "Subjects", icon: BookOpen, body: <SubjectsTool editable={false} /> }, { title: "Results", icon: BarChart3, wide: true, body: <ResultsSummary scope="all" /> }] },
      assessments: {
        title: "Assessments", subtitle: "School tests and exams in your year (view only)",
        metrics: [{ icon: ClipboardCheck, label: "Tests & exams", value: <Count of="year" /> }],
        blocks: [{ title: "Tests & exams", icon: ClipboardCheck, wide: true, body: <AssessmentTable view="year" empty="No school tests or exams for this year yet." /> }],
        note: "You can follow every test and exam in your year. Subject teachers set school tests; the exam board sets exams.",
      },
      calendar: { title: "Calendar", subtitle: "Events, tests and exams in your year", blocks: [{ title: "Year events", sub: "Events you add are seen by your year’s students and staff", icon: CalendarDays, wide: true, body: <EventsManager scope="year-admin" /> }, { title: "Coming up", icon: CalendarCheck, wide: true, body: <UpcomingList view="year" limit={20} empty="Nothing coming up." /> }] },
      messages: { title: "Messages", subtitle: "Direct messages and the staff room", blocks: [{ title: "Direct messages", sub: "One-to-one conversations", icon: MessageSquare, wide: true, body: <DirectMessages /> }, { title: "Staff room", sub: "All staff can read and post here", icon: MessageCircle, wide: true, body: <SpaceChat space="staff-room" /> }] },
      reports: { title: "Reports", subtitle: "Reports for your selected year", blocks: [{ title: "Year attendance report", icon: CalendarCheck, wide: true, body: <AttendanceReport scope="year" /> }, { title: "Year results report", icon: BarChart3, wide: true, body: <ResultsReport scope="year" /> }, { title: "Student report card", icon: FileText, wide: true, body: <ReportCard pick="year" /> }] },
      spaces: { title: "Spaces", subtitle: "Your year team, and your year’s student space", blocks: [{ title: "Year team space", sub: "Staff working with your year", icon: Layers3, wide: true, body: <SpaceChat space="year-team" /> }, { title: "Year student space", sub: "Students in your selected year talk here; you can monitor it", icon: ShieldCheck, wide: true, body: <YearSpaceMonitor /> }] },
      notices: notices(true),
      profile,
    },
  },

  // ---------------- Exam board ----------------
  "exam-board": {
    label: "Exam board",
    nav: [
      { label: "Overview", icon: House },
      { label: "Exam calendar", icon: CalendarDays, slug: "calendar" },
      { label: "Exam papers", icon: Layers3, slug: "papers" },
      { label: "School tests", icon: ClipboardList, slug: "school-tests" },
      { label: "Candidates", icon: UsersRound, slug: "candidates" },
      { label: "Live monitoring", icon: Monitor, slug: "live" },
      { label: "Incidents", icon: AlertTriangle, slug: "incidents" },
      { label: "Marking & results", icon: BarChart3, slug: "results" },
      { label: "Reports", icon: FileText, slug: "reports" },
      { label: "Notice board", icon: Megaphone, slug: "notices" },
      { label: "Messages", icon: MessageSquare, slug: "messages" },
      { label: "Spaces", icon: MessageCircle, slug: "spaces", tag: "STAFF" },
    ],
    sections: {
      calendar: {
        title: "Exam calendar", subtitle: "Confirmed exams", headerAction: <CreateAssessmentButton kind="exam" />,
        metrics: [{ icon: CalendarDays, label: "Confirmed exams", value: <Count of="exam-calendar" /> }],
        blocks: [{ title: "Confirmed exams", icon: CalendarDays, wide: true, body: <AssessmentTable view="exam-calendar" empty="No confirmed exams. Approve papers in Exam papers." /> }],
      },
      papers: {
        title: "Exam papers", subtitle: "Review and approve exam papers", headerAction: <CreateAssessmentButton kind="exam" />,
        metrics: [{ icon: FileText, label: "Awaiting review", value: <Count of="exam-queue" /> }],
        blocks: [{ title: "Approval queue", icon: Layers3, wide: true, body: <AssessmentTable view="exam-queue" empty="No papers awaiting review." /> }],
      },
      "school-tests": {
        title: "School tests", subtitle: "Every school test set by subject teachers",
        metrics: [{ icon: ClipboardList, label: "School tests", value: <Count of="school-tests" /> }],
        blocks: [{ title: "School tests", icon: ClipboardList, wide: true, body: <AssessmentTable view="school-tests" empty="No school tests filed yet." /> }],
      },
      candidates: { title: "Candidates", subtitle: "Students who sit exams", metrics: [{ icon: UsersRound, label: "Candidates", value: <Count of="students" /> }], blocks: [{ title: "Candidates", icon: UsersRound, wide: true, body: <PeopleList filter="students" empty="No students yet." /> }] },
      live: {
        title: "Live monitoring", subtitle: "Active formal exam sessions",
        metrics: [{ icon: Radio, label: "Live now", value: <LiveValue of="live" /> }, { icon: UsersRound, label: "Candidates in progress", value: <LiveValue of="connected" /> }, { icon: AlertTriangle, label: "Open incidents", value: <LiveValue of="flags" /> }],
        blocks: [{ title: "Today’s exams & school tests", sub: "Candidate status updates every few seconds", icon: Monitor, wide: true, body: <LiveExams /> }],
      },
      incidents: { title: "Incidents", subtitle: "Session events for review", metrics: [{ icon: AlertTriangle, label: "Open incidents", value: <LiveValue of="flags" /> }], blocks: [{ title: "Incidents", sub: "Logged automatically during exams and school tests (not mocks)", icon: AlertTriangle, wide: true, body: <IncidentsTable /> }] },
      results: {
        title: "Marking & results", subtitle: "Marking windows and result release",
        blocks: [
          { title: "Results", sub: "You mark and publish exam results. School test results are published by the teacher who set them.", icon: PencilLine, wide: true, body: <ResultsSummary scope="all" /> },
        ],
        note: "Students only see a graded result after the exam board publishes it.",
      },
      reports: { title: "Reports", subtitle: "Examination reports", blocks: [{ title: "Exam summary", sub: "Confirmed exams: submissions, averages, grade spread", icon: ClipboardCheck, wide: true, body: <AssessmentSummaryReport scope="exams" /> }, { title: "Exam results", sub: "Published exam results per student and subject", icon: BarChart3, wide: true, body: <ResultsReport scope="exams" /> }, { title: "Incidents report", icon: AlertTriangle, wide: true, body: <IncidentsReport /> }] },
      messages: { title: "Messages", subtitle: "Direct messages", blocks: [{ title: "Direct messages", sub: "One-to-one conversations", icon: MessageSquare, wide: true, body: <DirectMessages /> }] },
      spaces: { title: "Spaces", subtitle: "Exam team (staff only)", blocks: [{ title: "Exam team", icon: MessageCircle, wide: true, body: <SpaceChat space="exam-team" /> }] },
      notices: notices(false),
      profile,
    },
  },

  // ---------------- Class teacher ----------------
  "class-teacher": {
    label: "Class teacher",
    nav: [
      { label: "Overview", icon: House },
      { label: "My class", icon: UsersRound, slug: "my-class" },
      { label: "Attendance", icon: CalendarDays, slug: "attendance" },
      { label: "Classwork", icon: BookOpen, slug: "classwork" },
      { label: "Group projects", icon: UsersRound, slug: "groups" },
      { label: "Spaces", icon: MessageCircle, slug: "spaces" },
      { label: "Assessments", icon: SquareCheck, slug: "assessments" },
      { label: "Resources", icon: FolderOpen, slug: "resources" },
      { label: "Notice board", icon: Megaphone, slug: "notices" },
      { label: "Messages", icon: BellRing, slug: "messages" },
      { label: "Reports", icon: BarChart3, slug: "reports" },
    ],
    sections: {
      "my-class": { title: "My class", subtitle: "Students and timetable for your class", blocks: [{ title: "Class roster", icon: UsersRound, wide: true, body: <MyClassRoster /> }, { title: "Class president", sub: "Moderates the students-only space", icon: ShieldCheck, wide: true, body: <ClassPresidentPicker /> }, { title: "Class timetable", icon: CalendarDays, wide: true, body: <TimetableView scope="my-class" /> }] },
      attendance: {
        title: "Attendance", subtitle: "Your class register",
        metrics: [{ icon: CalendarCheck, label: "Present today", value: <AttendanceValue of="class-today" /> }, { icon: BarChart3, label: "Last 5 school days", value: <AttendanceValue of="class-week" /> }],
        blocks: [{ title: "Take the register", icon: CalendarCheck, wide: true, body: <Register /> }, { title: "Last 5 school days", icon: CalendarDays, body: <AttendanceChart scope="class" /> }, { title: "Follow-ups", sub: "Absent 2+ days", icon: AlertTriangle, body: <AttendanceFollowUps /> }],
      },
      classwork: { title: "Classwork", subtitle: "Set work for your class, then mark and return it", headerAction: <NewTaskButton />, metrics: [{ icon: ClipboardCheck, label: "Submissions to return", value: <WorkToReturnCount /> }], blocks: [{ title: "Classwork you’ve set", icon: BookOpen, wide: true, body: <TeacherTasks /> }] },
      spaces: { title: "Spaces", subtitle: "Talk with your class", blocks: [{ title: "Class space", sub: "You and the students in your class", icon: MessageCircle, wide: true, body: <ClassSpace as="teacher" /> }], note: "Your students also have a students-only space that teachers can’t see. Appoint a class president to moderate it under My class." },
      groups: { title: "Group projects", subtitle: "Assign projects to groups of students and mark their submissions", headerAction: <AssignProjectButton />, blocks: [{ title: "Projects you’ve assigned", sub: "Each group gets a private page that locks when its timeline ends", icon: UsersRound, wide: true, body: <TeacherProjects /> }] },

      assessments: {
        title: "Assessments", subtitle: "Mock tests you create, and upcoming tests and exams", headerAction: <CreateAssessmentButton kind="mock" label="Create class mock" />,
        blocks: [
          { title: "My mock tests", icon: SquareCheck, wide: true, body: <AssessmentTable view="mine" empty="You haven’t created any mock tests yet." /> },
          { title: "Mock results", icon: BarChart3, wide: true, body: <ResultsSummary scope="mine" /> },
          { title: "Upcoming school tests & exams", icon: CalendarDays, wide: true, body: <UpcomingList view="class" limit={20} empty="Nothing coming up." /> },
        ],
        note: "Class teachers create mock tests. School tests come from subject teachers, and exams from the exam board.",
      },
      messages: { title: "Messages", subtitle: "Direct messages and the staff room", blocks: [{ title: "Direct messages", sub: "One-to-one conversations", icon: MessageSquare, wide: true, body: <DirectMessages /> }, { title: "Staff room", sub: "All staff can read and post here", icon: MessageCircle, wide: true, body: <SpaceChat space="staff-room" /> }] },
      resources: { title: "Resources", subtitle: "Materials you share with your class", headerAction: <ShareResourceButton />, blocks: [{ title: "Shared by you", icon: FolderOpen, wide: true, body: <MySharedResources /> }] },
      reports: { title: "Reports", subtitle: "Class reports", blocks: [{ title: "Class attendance report", icon: CalendarCheck, wide: true, body: <AttendanceReport scope="class" /> }, { title: "Class results report", icon: BarChart3, wide: true, body: <ResultsReport scope="class" /> }, { title: "Student report card", icon: FileText, wide: true, body: <ReportCard pick="class" /> }] },
      notices: notices(false),
      profile,
    },
  },

  // ---------------- Subject teacher ----------------
  "subject-teacher": {
    label: "Subject teacher",
    nav: [
      { label: "Overview", icon: House },
      { label: "My subjects", icon: Layers3, slug: "subjects" },
      { label: "My classes", icon: UsersRound, slug: "classes" },
      { label: "Timetable", icon: CalendarDays, slug: "timetable" },
      { label: "Classwork", icon: BookOpen, slug: "classwork" },
      { label: "Group projects", icon: UsersRound, slug: "groups" },
      { label: "Assessments", icon: ClipboardCheck, slug: "assessments" },
      { label: "Results", icon: BarChart3, slug: "results" },
      { label: "Resources", icon: FolderOpen, slug: "resources" },
      { label: "Notice board", icon: Megaphone, slug: "notices" },
      { label: "Messages", icon: BellRing, slug: "messages" },
      { label: "Spaces", icon: MessageCircle, slug: "spaces" },
    ],
    sections: {
      subjects: { title: "My subjects", subtitle: "Subjects you’ve been assigned", blocks: [{ title: "My subjects", icon: Layers3, wide: true, body: <MySubjects /> }, { title: "All subjects at your institution", icon: BookOpen, wide: true, body: <SubjectsTool editable={false} /> }] },
      classes: { title: "My classes", subtitle: "Classes you teach", metrics: [{ icon: UsersRound, label: "Classes" , value: <PlacementCountValue of="my-classes" /> }, { icon: UsersRound, label: "Students taught", value: <PlacementCountValue of="my-students" /> }], blocks: [{ title: "Classes I teach", icon: UsersRound, wide: true, body: <MyTeaching /> }] },
      timetable: { title: "Timetable", subtitle: "Your teaching week", blocks: [{ title: "This week", icon: CalendarDays, wide: true, body: <TimetableView scope="teacher" /> }] },
      classwork: { title: "Classwork", subtitle: "Set work for your classes, then mark and return it", headerAction: <NewTaskButton />, metrics: [{ icon: ClipboardCheck, label: "Submissions to return", value: <WorkToReturnCount /> }], blocks: [{ title: "Classwork you’ve set", icon: BookOpen, wide: true, body: <TeacherTasks /> }, { title: "Tests to mark", sub: "Tests with submissions waiting", icon: ClipboardCheck, wide: true, body: <MarkingQueue /> }] },
      assessments: {
        title: "Assessments", subtitle: "Your school tests and practice mocks",
        headerAction: <div className="header-actions"><CreateAssessmentButton kind="mock" label="Practice mock" /><CreateAssessmentButton kind="school-test" /></div>,
        blocks: [{ title: "Created by you", icon: ClipboardCheck, wide: true, body: <AssessmentTable view="mine" empty="You haven’t created any tests yet." /> }],
        note: "School tests are marked graded or non-graded and filed with the exam board, year admin and school admin. Exams are set by the exam board.",
      },
      results: { title: "Results", subtitle: "Mark and publish results for tests you set", metrics: [{ icon: ClipboardCheck, label: "Answers to mark", value: <ToMarkCount /> }], blocks: [{ title: "Your tests", icon: BarChart3, wide: true, body: <ResultsSummary scope="mine" /> }, { title: "Results report", sub: "Your published results per student and subject", icon: FileText, wide: true, body: <ResultsReport scope="mine" /> }, { title: "Incidents during your school tests", sub: "Leaving the test screen, going offline, time running out", icon: AlertTriangle, wide: true, body: <IncidentsTable mine /> }] },
      messages: { title: "Messages", subtitle: "Direct messages and the staff room", blocks: [{ title: "Direct messages", sub: "One-to-one conversations", icon: MessageSquare, wide: true, body: <DirectMessages /> }, { title: "Staff room", sub: "All staff can read and post here", icon: MessageCircle, wide: true, body: <SpaceChat space="staff-room" /> }] },
      resources: { title: "Resources", subtitle: "Materials you share with your classes", headerAction: <ShareResourceButton />, blocks: [{ title: "Shared by you", icon: FolderOpen, wide: true, body: <MySharedResources /> }] },
      groups: { title: "Group projects", subtitle: "Assign projects to groups of students and mark their submissions", headerAction: <AssignProjectButton />, blocks: [{ title: "Projects you’ve assigned", sub: "Each group gets a private page that locks when its timeline ends", icon: UsersRound, wide: true, body: <TeacherProjects /> }] },
      spaces: { title: "Spaces", subtitle: "Teaching spaces", blocks: [{ title: "Teachers’ space", icon: MessageCircle, wide: true, body: <SpaceChat space="teachers" /> }] },
      notices: notices(false),
      profile,
    },
  },

  // ---------------- Student ----------------
  student: {
    label: "Student",
    nav: [
      { label: "Home", icon: House },
      { label: "My timetable", icon: CalendarDays, slug: "timetable" },
      { label: "My subjects", icon: BookOpen, slug: "subjects" },
      { label: "Assignments", icon: FileText, slug: "assignments" },
      { label: "Assessments", icon: SquareCheck, slug: "assessments" },
      { label: "Results", icon: BarChart3, slug: "results" },
      { label: "Resources", icon: FolderOpen, slug: "resources" },
      { label: "Spaces", icon: UsersRound, slug: "spaces", tag: "SPACES" },
      { label: "Groups", icon: Layers3, slug: "groups" },
      { label: "Notice board", icon: Megaphone, slug: "notices" },
      { label: "Messages", icon: MessageCircle, slug: "messages" },
      { label: "Fees", icon: Wallet, slug: "fees" },
      { label: "Profile", icon: UserRound, slug: "profile" },
    ],
    sections: {
      timetable: { title: "My timetable", subtitle: "Lessons and schedule", blocks: [{ title: "This week", icon: CalendarDays, wide: true, body: <TimetableView scope="student" /> }, { title: "Coming up", icon: CalendarCheck, body: <UpcomingList view="student" empty="No tests or exams coming up." /> }, { title: "My attendance", icon: CalendarDays, body: <StudentAttendance /> }] },
      subjects: { title: "My subjects", subtitle: "Your class and subjects", blocks: [{ title: "My class", icon: UsersRound, body: <p className="muted-text"><StudentPlacementLabel /></p> }, { title: "Subjects", icon: BookOpen, body: <SubjectsTool editable={false} /> }] },
      assignments: { title: "Assignments", subtitle: "Classwork from your teachers", metrics: [{ icon: FileText, label: "Still to submit", value: <DueWorkCount /> }], blocks: [{ title: "Your classwork", icon: FileText, wide: true, body: <MyAssignments /> }] },
      fees: { title: "Fees", subtitle: "Your fees, payments recorded by your institution, and your balance", blocks: [{ title: "My fees", icon: Wallet, wide: true, body: <MyFees /> }] },
      assessments: {
        title: "Assessments", subtitle: "Practice mocks, school tests and exams", headerAction: <CreateAssessmentButton kind="mock" label="Create practice mock" />,
        blocks: [{ title: "Your assessments", icon: SquareCheck, wide: true, body: <AssessmentTable view="student" empty="No assessments yet. Create a practice mock to get started." /> }],
        note: "Practice mocks you create are private to you and don’t count towards your grades. You see their result as soon as you submit.",
      },
      results: { title: "Results", subtitle: "Your marks once they’re published", blocks: [{ title: "Results", icon: BarChart3, wide: true, body: <MyResults /> }, { title: "My report card", icon: FileText, wide: true, body: <ReportCard pick="self" /> }] },
      resources: { title: "Resources", subtitle: "Materials from your teachers and your own study notes", blocks: [{ title: "Shared by your teachers", icon: FolderOpen, wide: true, body: <ClassResources /> }, { title: "My study notes", sub: "Private to you", icon: FileText, wide: true, body: <StudyNotes /> }] },
      spaces: { title: "Spaces", subtitle: "Chat with your class and your year", blocks: [{ title: "Class space", sub: "Your class and your class teacher", icon: UsersRound, wide: true, body: <ClassSpace as="student" /> }, { title: "Students’ space", sub: "Just the students in your class — no teachers", icon: UsersRound, wide: true, body: <StudentsSpace /> }, { title: "Year space", sub: "Students in your year", icon: UsersRound, wide: true, body: <YearSpace /> }], note: "Be kind and respectful. Spaces follow the community guidelines and are monitored by your institution." },
      groups: {
        title: "Groups", subtitle: "Group study with classmates, and group projects from your teachers",
        headerAction: <StartStudyGroupButton />,
        metrics: [{ icon: UsersRound, label: "Active groups", value: <ActiveGroupCount /> }],
        blocks: [{ title: "Active", sub: "Open until their timeline ends", icon: UsersRound, wide: true, body: <GroupList which="active" /> }, { title: "Archive", sub: "Locked groups you can still read", icon: FolderOpen, wide: true, body: <GroupList which="archived" /> }],
        note: "Anyone can start a group study with at least one classmate from their year. Group projects are assigned by teachers to students in the same year (they can be from different classes). Each group page is private to its members, follows the community guidelines, and locks automatically when its timeline ends.",
      },
      messages: { title: "Messages", subtitle: "Talk with your teachers", blocks: [{ title: "Direct messages", sub: "One-to-one conversations", icon: MessageSquare, wide: true, body: <DirectMessages /> }] },
      notices: notices(false),
      profile: { ...profile, blocks: [...profile.blocks, { title: "Parents & guardians", sub: "Who can see your results, attendance and fees", icon: HeartHandshake, wide: true, body: <StudentGuardians /> }, { title: "Request a change to my record", sub: "Ask your admin to correct your name, class or details", icon: ClipboardCheck, wide: true, body: <StudentRecordRequests /> }] },
      help: {
        title: "Help & guidelines", subtitle: "Using A-set and community guidelines",
        blocks: [
          { title: "Community guidelines", icon: ShieldCheck, body: <ul className="check-list"><li>Be respectful in spaces and messages.</li><li>Don’t share your login with anyone.</li><li>Report anything that worries you.</li></ul> },
          { title: "Need help?", icon: CircleHelp, body: <><p className="muted-text">For account problems, speak to your institution admin. For anything else, visit our help centre.</p><a className="soft-button" href="/contact">Contact & Help</a></> },
        ],
      },
    },
  },

  // ---------------- Parent / guardian ----------------
  guardian: {
    label: "Parent/guardian",
    nav: [
      { label: "Overview", icon: House },
      { label: "Results", icon: BarChart3, slug: "results" },
      { label: "Attendance", icon: CalendarCheck, slug: "attendance" },
      { label: "Fees", icon: Wallet, slug: "fees" },
      { label: "Notice board", icon: Megaphone, slug: "notices" },
      { label: "Messages", icon: MessageSquare, slug: "messages" },
      { label: "Profile", icon: UserRound, slug: "profile" },
    ],
    sections: {
      results: { title: "Results", subtitle: "Published results and report card", headerAction: <ChildSwitcher />, blocks: [{ title: "Published results", sub: "School tests and exams once results are released", icon: BarChart3, wide: true, body: <ChildResults /> }, { title: "Report card", icon: FileText, wide: true, body: <ChildReport /> }] },
      attendance: { title: "Attendance", subtitle: "Registers taken by the class teacher", headerAction: <ChildSwitcher />, blocks: [{ title: "Attendance", sub: "Late counts as attending", icon: CalendarCheck, wide: true, body: <ChildAttendance /> }] },
      fees: { title: "Fees", subtitle: "Fees, payments recorded by the school, and balance", headerAction: <ChildSwitcher />, blocks: [{ title: "Fees", icon: Wallet, wide: true, body: <ChildFees /> }] },
      notices: notices(false),
      messages: { title: "Messages", subtitle: "Talk with the school admin and your child’s teachers", blocks: [{ title: "Direct messages", sub: "One-to-one conversations", icon: MessageSquare, wide: true, body: <DirectMessages /> }] },
      profile: { ...profile, blocks: [...profile.blocks, { title: "My children", icon: HeartHandshake, wide: true, body: <MyChildren /> }, { title: "Add another child", sub: "Use a new invite code from the school", icon: HeartHandshake, body: <AddChild /> }] },
    },
  },
};

export function navFor(role: Role, active?: string) {
  return WORKSPACES[role].nav.map((n) => ({
    label: n.label, icon: n.icon, tag: n.tag,
    href: n.slug ? `/platform/${role}/${n.slug}` : `/platform/${role}`,
    active: (n.slug ?? "") === (active ?? ""),
  }));
}

export function sectionSlugs(role: Role) {
  return Object.keys(WORKSPACES[role].sections);
}
