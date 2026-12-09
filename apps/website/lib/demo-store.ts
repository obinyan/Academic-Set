// TEMPORARY sample-data account store.
// Everything here lives in the browser's localStorage so the full sign-up / sign-in
// flow can be tested before a real backend exists (build step 6). Passwords are stored
// in plain text, so this must be replaced before any real users are onboarded.

export type Role = "admin" | "year-admin" | "exam-board" | "class-teacher" | "subject-teacher" | "student";
export type SignInGroup = "student" | "teacher" | "staff";

export type Institution = {
  id: string;
  name: string;
  code: string;
  /** Shown before money amounts, e.g. ₦ */
  currency?: string;
  teacherCode: string;
  studentCode: string;
  teacherCodeActive: boolean;
  studentCodeActive: boolean;
  createdAt: string;
};

export type User = {
  id: string;
  institutionId: string;
  name: string;
  email: string;
  password: string;
  roles: Role[];
  /** Year admins: the years they can see. The first is the one their login was created for. */
  yearGroups?: string[];
  createdBy?: string;
  createdAt: string;
};

export type Session = { userId: string; role: Role };

export type AssessmentKind = "mock" | "school-test" | "exam";
/** mock: published · school-test: filed (self-approved by the subject teacher) · exam: in-review → approved */
export type AssessmentStatus = "published" | "filed" | "in-review" | "approved";
export type Assessment = {
  id: string;
  institutionId: string;
  kind: AssessmentKind;
  title: string;
  subject: string;
  yearGroup: string;
  className?: string;
  date: string;
  durationMins: number;
  graded?: boolean;
  status: AssessmentStatus;
  createdBy: string;
  createdByName: string;
  creatorRole: Role;
  approvedByName?: string;
  questions: Question[];
  /** Students only see marks for school tests and exams after results are published. */
  resultsPublished?: boolean;
  publishedAt?: string;
  publishedByName?: string;
  createdAt: string;
};
export type QuestionType = "mcq" | "true-false" | "short";
export type Question = {
  id: string;
  type: QuestionType;
  prompt: string;
  /** mcq: the choices */
  options?: string[];
  /** mcq: index of the correct option · true-false: true/false · short: a model answer for the marker */
  answer?: number | boolean | string;
  marks: number;
};
export type AnswerValue = number | boolean | string;
export type Attempt = {
  id: string;
  institutionId: string;
  assessmentId: string;
  studentId: string;
  studentName: string;
  startedAt: string;
  submittedAt?: string;
  answers: Record<string, AnswerValue>;
  /** marks per question: set automatically for mcq/true-false, by a marker for short answers */
  scores: Record<string, number>;
};
export type AssignmentKind = "student" | "class-teacher" | "subject-teacher";
/** Placing people: a student in a class, a class teacher of a class, or a subject teacher for a subject in a class. */
export type Assignment = { id: string; institutionId: string; kind: AssignmentKind; userId: string; yearGroup: string; className: string; subject?: string };
export type AttendanceMark = "present" | "absent" | "late";
export type AttendanceRecord = { id: string; institutionId: string; date: string; yearGroup: string; className: string; marks: Record<string, AttendanceMark>; takenBy: string; takenByName: string };
export type YearGroup = { id: string; institutionId: string; name: string; classes: string[] };

export type Weekday = 1 | 2 | 3 | 4 | 5; // Monday … Friday
export type Lesson = { id: string; institutionId: string; yearGroup: string; className: string; day: Weekday; start: string; end: string; subject: string; teacherId?: string; room?: string };

export type AssignmentTask = {
  id: string; institutionId: string; title: string; instructions: string; subject: string; yearGroup: string; className: string;
  dueDate: string; maxMarks: number; createdBy: string; createdByName: string; createdAt: string;
};
export type Submission = {
  id: string; institutionId: string; taskId: string; studentId: string; studentName: string; text: string; link?: string;
  submittedAt: string; late: boolean; mark?: number; feedback?: string; returnedAt?: string;
};

export type FeeItem = { id: string; institutionId: string; name: string; amount: number; term: string; yearGroup?: string; dueDate?: string; createdAt: string };
/** How the money was paid. Payments are always made OUTSIDE A-set; the platform only records them. */
export type PaymentMethod = "cash" | "bank-transfer" | "mobile-transfer" | "cheque" | "card" | "other";
export type Payment = {
  id: string; institutionId: string; studentId: string; feeItemId: string; amount: number; method: PaymentMethod; date: string; reference?: string;
  /** Transfers and cheques are "pending" until the admin confirms the money arrived / cleared. */
  status: "verified" | "pending"; recordedByName: string; createdAt: string;
};

export type IncidentType = "focus-lost" | "offline" | "reconnected" | "time-up";
export type Incident = {
  id: string; institutionId: string; assessmentId: string; attemptId: string; studentId: string; studentName: string;
  type: IncidentType; at: string; status: "open" | "resolved"; note?: string; resolvedByName?: string;
};
export type Subject = { id: string; institutionId: string; name: string };
export type SpaceMessage = { id: string; institutionId: string; space: string; userId: string; userName: string; text: string; createdAt: string };

type Db = {
  institutions: Institution[];
  users: User[];
  session: Session | null;
  assessments: Assessment[];
  years: YearGroup[];
  subjects: Subject[];
  messages: SpaceMessage[];
  assignments: Assignment[];
  attempts: Attempt[];
  attendance: AttendanceRecord[];
  lessons: Lesson[];
  tasks: AssignmentTask[];
  submissions: Submission[];
  feeItems: FeeItem[];
  payments: Payment[];
  incidents: Incident[];
};

export const ROLE_LABEL: Record<Role, string> = {
  admin: "General admin",
  "year-admin": "Year admin",
  "exam-board": "Exam board",
  "class-teacher": "Class teacher",
  "subject-teacher": "Subject teacher",
  student: "Student",
};

export const ROLE_HOME: Record<Role, string> = {
  admin: "/platform/admin",
  "year-admin": "/platform/year-admin",
  "exam-board": "/platform/exam-board",
  "class-teacher": "/platform/class-teacher",
  "subject-teacher": "/platform/subject-teacher",
  student: "/platform/student",
};

const KEY = "aset-demo-db-v1";
const EVENT = "aset-demo-db-change";
const empty = (): Db => ({ institutions: [], users: [], session: null, assessments: [], years: [], subjects: [], messages: [], assignments: [], attempts: [], attendance: [], lessons: [], tasks: [], submissions: [], feeItems: [], payments: [], incidents: [] });

function read(): Db {
  if (typeof window === "undefined") return empty();
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return empty();
    const db: Db = { ...empty(), ...JSON.parse(raw) };
    // Accounts saved before multi-year access had a single `yearGroup`.
    for (const u of db.users as (User & { yearGroup?: string })[]) {
      if (u.yearGroup && !u.yearGroups) u.yearGroups = [u.yearGroup];
      delete u.yearGroup;
    }
    for (const a of db.assessments) a.questions = a.questions ?? [];
    return db;
  } catch {
    return empty();
  }
}

function write(db: Db) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    /* storage unavailable: changes last for this page only */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

const id = () => Math.random().toString(36).slice(2, 10);
function randomCode(prefix: string, length = 6) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < length; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return `${prefix}-${out}`;
}
export function tempPassword() {
  return randomCode("Aset", 8).replace("-", "!");
}

const norm = (value: string) => value.trim().toLowerCase();
type Result<T> = { ok: true; value: T } | { ok: false; error: string };

// ---------- Reads ----------

export function getState() {
  const db = read();
  const user = db.session ? db.users.find((u) => u.id === db.session!.userId) ?? null : null;
  const institution = user ? db.institutions.find((i) => i.id === user.institutionId) ?? null : null;
  return { db, user, institution, role: user ? db.session!.role : null };
}

export function institutionUsers(institutionId: string) {
  return read().users.filter((u) => u.institutionId === institutionId);
}

// ---------- Sign-up ----------

export function signUpAdmin(input: { institutionName: string; name: string; email: string; password: string }): Result<User> {
  const db = read();
  if (db.users.some((u) => norm(u.email) === norm(input.email))) return { ok: false, error: "An account with this email already exists. Sign in instead." };
  const institution: Institution = {
    id: id(),
    name: input.institutionName.trim(),
    code: randomCode("AS", 5),
    currency: "₦",
    teacherCode: randomCode("TCH"),
    studentCode: randomCode("STU"),
    teacherCodeActive: true,
    studentCodeActive: true,
    createdAt: new Date().toISOString(),
  };
  const user: User = { id: id(), institutionId: institution.id, name: input.name.trim(), email: input.email.trim(), password: input.password, roles: ["admin"], createdAt: new Date().toISOString() };
  db.institutions.push(institution);
  db.users.push(user);
  db.session = { userId: user.id, role: "admin" };
  write(db);
  return { ok: true, value: user };
}

export function signUpWithCode(input: { kind: "student" | "class-teacher" | "subject-teacher"; institutionCode: string; accessCode: string; name: string; email: string; password: string }): Result<User> {
  const db = read();
  const institution = db.institutions.find((i) => norm(i.code) === norm(input.institutionCode));
  if (!institution) return { ok: false, error: "We couldn't find an institution with that code." };
  const isStudent = input.kind === "student";
  const expected = isStudent ? institution.studentCode : institution.teacherCode;
  const active = isStudent ? institution.studentCodeActive : institution.teacherCodeActive;
  if (norm(expected) !== norm(input.accessCode)) return { ok: false, error: `That ${isStudent ? "student" : "teacher"} access code is not valid for this institution.` };
  if (!active) return { ok: false, error: "This access code has been turned off. Ask your institution admin for a new one." };
  if (db.users.some((u) => norm(u.email) === norm(input.email))) return { ok: false, error: "An account with this email already exists. Sign in instead." };
  const user: User = { id: id(), institutionId: institution.id, name: input.name.trim(), email: input.email.trim(), password: input.password, roles: [input.kind], createdAt: new Date().toISOString() };
  db.users.push(user);
  db.session = { userId: user.id, role: input.kind };
  write(db);
  return { ok: true, value: user };
}

// ---------- Sign-in ----------

export function signIn(input: { group: SignInGroup; staffRole?: Role; institutionCode: string; email: string; password: string }): Result<Role> {
  const db = read();
  const institution = db.institutions.find((i) => norm(i.code) === norm(input.institutionCode));
  if (!institution) return { ok: false, error: "We couldn't find an institution with that code." };
  const user = db.users.find((u) => u.institutionId === institution.id && norm(u.email) === norm(input.email));
  if (!user || user.password !== input.password) return { ok: false, error: "Email or password is incorrect." };

  let role: Role | undefined;
  if (input.group === "student") role = user.roles.includes("student") ? "student" : undefined;
  if (input.group === "teacher") role = user.roles.find((r) => r === "class-teacher" || r === "subject-teacher");
  if (input.group === "staff") role = input.staffRole && user.roles.includes(input.staffRole) ? input.staffRole : undefined;
  if (!role) return { ok: false, error: "This account doesn't have access to the option you selected." };

  db.session = { userId: user.id, role };
  write(db);
  return { ok: true, value: role };
}

export function signOut() {
  const db = read();
  db.session = null;
  write(db);
}

export function switchRole(role: Role) {
  const db = read();
  const user = db.session && db.users.find((u) => u.id === db.session!.userId);
  if (!user || !user.roles.includes(role)) return false;
  db.session = { userId: user.id, role };
  write(db);
  return true;
}

/** Lets a class teacher add subject teaching (or the reverse) from inside their workspace. */
export function addTeachingRole(role: "class-teacher" | "subject-teacher") {
  const db = read();
  const user = db.session && db.users.find((u) => u.id === db.session!.userId);
  if (!user) return false;
  if (!user.roles.includes(role)) user.roles.push(role);
  db.session = { userId: user.id, role };
  write(db);
  return true;
}

// ---------- Admin actions ----------

function currentAdmin(db: Db) {
  const user = db.session && db.users.find((u) => u.id === db.session!.userId);
  return user && user.roles.includes("admin") ? user : null;
}

export function createStaffAccount(input: { role: "year-admin" | "exam-board"; name: string; email: string; yearGroup?: string }): Result<{ user: User; password: string; institutionCode: string }> {
  const db = read();
  const admin = currentAdmin(db);
  if (!admin) return { ok: false, error: "Only a general admin can create staff accounts." };
  if (db.users.some((u) => norm(u.email) === norm(input.email))) return { ok: false, error: "An account with this email already exists." };
  const password = tempPassword();
  const user: User = { id: id(), institutionId: admin.institutionId, name: input.name.trim(), email: input.email.trim(), password, roles: [input.role], yearGroups: input.role === "year-admin" && input.yearGroup?.trim() ? [input.yearGroup.trim()] : undefined, createdBy: admin.id, createdAt: new Date().toISOString() };
  db.users.push(user);
  write(db);
  const institution = db.institutions.find((i) => i.id === admin.institutionId)!;
  return { ok: true, value: { user, password, institutionCode: institution.code } };
}

export function regenerateAccessCode(kind: "teacher" | "student") {
  const db = read();
  const admin = currentAdmin(db);
  const institution = admin && db.institutions.find((i) => i.id === admin.institutionId);
  if (!institution) return;
  if (kind === "teacher") institution.teacherCode = randomCode("TCH");
  else institution.studentCode = randomCode("STU");
  write(db);
}

export function setAccessCodeActive(kind: "teacher" | "student", active: boolean) {
  const db = read();
  const admin = currentAdmin(db);
  const institution = admin && db.institutions.find((i) => i.id === admin.institutionId);
  if (!institution) return;
  if (kind === "teacher") institution.teacherCodeActive = active;
  else institution.studentCodeActive = active;
  write(db);
}

/** Only the general admin can give a year admin access to more years. */
export function grantYearAccess(userId: string, year: string) {
  const db = read();
  const admin = currentAdmin(db);
  const user = admin && db.users.find((u) => u.id === userId && u.institutionId === admin.institutionId && u.roles.includes("year-admin"));
  const clean = year.trim();
  if (!user || !clean) return;
  user.yearGroups = user.yearGroups ?? [];
  if (!user.yearGroups.some((y) => norm(y) === norm(clean))) user.yearGroups.push(clean);
  write(db);
}

export function revokeYearAccess(userId: string, year: string) {
  const db = read();
  const admin = currentAdmin(db);
  const user = admin && db.users.find((u) => u.id === userId && u.institutionId === admin.institutionId);
  if (!user?.yearGroups || user.yearGroups.length <= 1) return; // keep the year their login was created for
  user.yearGroups = user.yearGroups.filter((y) => y !== year);
  write(db);
}

/** General admin resets someone's password and gets a new temporary one to share. */
export function resetPassword(userId: string): string | null {
  const db = read();
  const admin = currentAdmin(db);
  const user = admin && db.users.find((u) => u.id === userId && u.institutionId === admin.institutionId);
  if (!user || user.id === admin!.id) return null;
  user.password = tempPassword();
  write(db);
  return user.password;
}

export function removeUser(userId: string) {
  const db = read();
  const admin = currentAdmin(db);
  if (!admin || userId === admin.id) return;
  db.users = db.users.filter((u) => !(u.id === userId && u.institutionId === admin.institutionId));
  db.assignments = db.assignments.filter((a) => a.userId !== userId);
  write(db);
}

// ---------- Content: tests & exams, years & classes, subjects, messages ----------

function sessionUser(db: Db) {
  const user = db.session && db.users.find((u) => u.id === db.session!.userId);
  return user && db.session ? { user, role: db.session.role } : null;
}

export function institutionContent(institutionId: string) {
  const db = read();
  const mine = <T extends { institutionId: string }>(list: T[]) => list.filter((x) => x.institutionId === institutionId);
  return { assessments: mine(db.assessments), years: mine(db.years), subjects: mine(db.subjects), messages: mine(db.messages), assignments: mine(db.assignments), attempts: mine(db.attempts), attendance: mine(db.attendance),
    lessons: mine(db.lessons), tasks: mine(db.tasks), submissions: mine(db.submissions), feeItems: mine(db.feeItems), payments: mine(db.payments), incidents: mine(db.incidents) };
}

/** Who may create what: anyone → mock; subject teacher → school test; exam board → exam. */
export function canCreate(role: Role | null, kind: AssessmentKind) {
  if (!role) return false;
  if (kind === "mock") return role === "student" || role === "class-teacher" || role === "subject-teacher";
  if (kind === "school-test") return role === "subject-teacher";
  return role === "exam-board";
}

export function createAssessment(input: { kind: AssessmentKind; title: string; subject: string; yearGroup: string; className?: string; date: string; durationMins: number; graded?: boolean }): Result<Assessment> {
  const db = read();
  const me = sessionUser(db);
  if (!me) return { ok: false, error: "Sign in to create tests." };
  if (!canCreate(me.role, input.kind)) return { ok: false, error: "Your role can't create this kind of assessment." };
  const a: Assessment = {
    id: id(), institutionId: me.user.institutionId, kind: input.kind,
    title: input.title.trim(), subject: input.subject.trim(), yearGroup: input.yearGroup.trim(), className: input.className?.trim() || undefined,
    date: input.date, durationMins: input.durationMins, questions: [],
    // A student's own practice mock shows its result as soon as it's submitted.
    resultsPublished: input.kind === "mock" && me.role === "student" ? true : undefined,
    graded: input.kind === "school-test" ? !!input.graded : input.kind === "exam" ? true : false,
    status: input.kind === "mock" ? "published" : input.kind === "school-test" ? "filed" : "in-review",
    createdBy: me.user.id, createdByName: me.user.name, creatorRole: me.role, createdAt: new Date().toISOString(),
  };
  db.assessments.push(a);
  write(db);
  return { ok: true, value: a };
}

export function approveExam(assessmentId: string) {
  const db = read();
  const me = sessionUser(db);
  const exam = db.assessments.find((a) => a.id === assessmentId && a.kind === "exam");
  if (!me || me.role !== "exam-board" || !exam || exam.institutionId !== me.user.institutionId) return;
  exam.status = "approved";
  exam.approvedByName = me.user.name;
  write(db);
}

export function deleteAssessment(assessmentId: string) {
  const db = read();
  const me = sessionUser(db);
  if (!me) return;
  const before = db.assessments.length;
  db.assessments = db.assessments.filter((a) => !(a.id === assessmentId && canEditAssessment(me.user, me.role, a)));
  if (db.assessments.length !== before) db.attempts = db.attempts.filter((t) => t.assessmentId !== assessmentId);
  write(db);
}

function adminInstitution(db: Db) {
  const admin = currentAdmin(db);
  return admin ? db.institutions.find((i) => i.id === admin.institutionId) ?? null : null;
}

export function addYear(name: string): Result<YearGroup> {
  const db = read();
  const inst = adminInstitution(db);
  const clean = name.trim();
  if (!inst) return { ok: false, error: "Only a general admin can create years." };
  if (!clean) return { ok: false, error: "Enter a year or level name." };
  if (db.years.some((y) => y.institutionId === inst.id && norm(y.name) === norm(clean))) return { ok: false, error: "That year already exists." };
  const year: YearGroup = { id: id(), institutionId: inst.id, name: clean, classes: [] };
  db.years.push(year);
  write(db);
  return { ok: true, value: year };
}

export function removeYear(yearId: string) {
  const db = read();
  const inst = adminInstitution(db);
  if (!inst) return;
  db.years = db.years.filter((y) => !(y.id === yearId && y.institutionId === inst.id));
  write(db);
}

export function addClass(yearId: string, className: string) {
  const db = read();
  const inst = adminInstitution(db);
  const year = inst && db.years.find((y) => y.id === yearId && y.institutionId === inst.id);
  const clean = className.trim();
  if (!year || !clean || year.classes.some((c) => norm(c) === norm(clean))) return;
  year.classes.push(clean);
  write(db);
}

export function removeClass(yearId: string, className: string) {
  const db = read();
  const inst = adminInstitution(db);
  const year = inst && db.years.find((y) => y.id === yearId && y.institutionId === inst.id);
  if (!year) return;
  year.classes = year.classes.filter((c) => c !== className);
  write(db);
}

export function addSubject(name: string) {
  const db = read();
  const inst = adminInstitution(db);
  const clean = name.trim();
  if (!inst || !clean || db.subjects.some((s) => s.institutionId === inst.id && norm(s.name) === norm(clean))) return;
  db.subjects.push({ id: id(), institutionId: inst.id, name: clean });
  write(db);
}

export function removeSubject(subjectId: string) {
  const db = read();
  const inst = adminInstitution(db);
  if (!inst) return;
  db.subjects = db.subjects.filter((s) => !(s.id === subjectId && s.institutionId === inst.id));
  write(db);
}

export function postMessage(space: string, text: string) {
  const db = read();
  const me = sessionUser(db);
  const clean = text.trim();
  if (!me || !clean) return false;
  db.messages.push({ id: id(), institutionId: me.user.institutionId, space, userId: me.user.id, userName: me.user.name, text: clean, createdAt: new Date().toISOString() });
  write(db);
  return true;
}

export function renameInstitution(name: string) {
  const db = read();
  const inst = adminInstitution(db);
  if (!inst || !name.trim()) return false;
  inst.name = name.trim();
  write(db);
  return true;
}

export function updateProfile(input: { name: string }) {
  const db = read();
  const me = sessionUser(db);
  if (!me || !input.name.trim()) return false;
  me.user.name = input.name.trim();
  write(db);
  return true;
}

export function changePassword(current: string, next: string): Result<true> {
  const db = read();
  const me = sessionUser(db);
  if (!me) return { ok: false, error: "Sign in first." };
  if (me.user.password !== current) return { ok: false, error: "Your current password is incorrect." };
  if (next.length < 8) return { ok: false, error: "Use at least 8 characters." };
  me.user.password = next;
  write(db);
  return { ok: true, value: true };
}

// ---------- Placing people ----------

export function placeStudent(userId: string, yearGroup: string, className: string) {
  const db = read();
  const inst = adminInstitution(db);
  const user = inst && db.users.find((u) => u.id === userId && u.institutionId === inst.id && u.roles.includes("student"));
  if (!user) return;
  db.assignments = db.assignments.filter((a) => !(a.kind === "student" && a.userId === userId));
  if (yearGroup && className) db.assignments.push({ id: id(), institutionId: inst!.id, kind: "student", userId, yearGroup, className });
  write(db);
}

/** One class teacher per class, and one class per class teacher. Pass an empty userId to clear. */
export function setClassTeacher(yearGroup: string, className: string, userId: string) {
  const db = read();
  const inst = adminInstitution(db);
  if (!inst) return;
  db.assignments = db.assignments.filter((a) => !(a.kind === "class-teacher" && a.institutionId === inst.id && ((same(a.yearGroup, yearGroup) && same(a.className, className)) || a.userId === userId)));
  const user = userId && db.users.find((u) => u.id === userId && u.institutionId === inst.id && u.roles.includes("class-teacher"));
  if (user) db.assignments.push({ id: id(), institutionId: inst.id, kind: "class-teacher", userId, yearGroup, className });
  write(db);
}

export function addTeaching(userId: string, subject: string, yearGroup: string, className: string) {
  const db = read();
  const inst = adminInstitution(db);
  const user = inst && db.users.find((u) => u.id === userId && u.institutionId === inst.id && u.roles.includes("subject-teacher"));
  if (!user || !subject.trim()) return;
  if (db.assignments.some((a) => a.kind === "subject-teacher" && a.userId === userId && same(a.subject, subject) && same(a.yearGroup, yearGroup) && same(a.className, className))) return;
  db.assignments.push({ id: id(), institutionId: inst!.id, kind: "subject-teacher", userId, yearGroup, className, subject: subject.trim() });
  write(db);
}

export function removeAssignment(assignmentId: string) {
  const db = read();
  const inst = adminInstitution(db);
  if (!inst) return;
  db.assignments = db.assignments.filter((a) => !(a.id === assignmentId && a.institutionId === inst.id));
  write(db);
}

// ---------- Questions, attempts, marking, results ----------

const same = (a?: string, b?: string) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();

/** Who can edit questions, mark and publish: the creator; the exam board for exams. */
export function canEditAssessment(user: User, role: Role | null, a: Assessment) {
  if (a.institutionId !== user.institutionId) return false;
  if (a.kind === "exam") return role === "exam-board";
  return a.createdBy === user.id;
}

/** Which students an assessment is for: its year (and class, if set). A student's own mock is just for them. */
export function isForStudent(a: Assessment, studentId: string, assignments: Assignment[]) {
  if (a.kind === "mock" && a.creatorRole === "student") return a.createdBy === studentId;
  if (a.kind === "exam" && a.status !== "approved") return false;
  const place = assignments.find((x) => x.kind === "student" && x.userId === studentId);
  if (!place) return false;
  return same(place.yearGroup, a.yearGroup) && (!a.className || same(place.className, a.className));
}

export function totalMarks(a: Assessment) {
  return a.questions.reduce((t, q) => t + (q.marks || 0), 0);
}

export function attemptScore(a: Assessment, t: Attempt) {
  const got = a.questions.reduce((sum, q) => sum + (t.scores[q.id] ?? 0), 0);
  const unmarked = a.questions.filter((q) => q.type === "short" && t.scores[q.id] === undefined).length;
  const total = totalMarks(a);
  return { got, total, percent: total ? Math.round((got / total) * 100) : 0, unmarked };
}

export function gradeFor(percent: number) {
  return percent >= 75 ? "A" : percent >= 60 ? "B" : percent >= 50 ? "C" : percent >= 45 ? "D" : percent >= 40 ? "E" : "F";
}

export function saveQuestions(assessmentId: string, questions: Question[]): Result<true> {
  const db = read();
  const me = sessionUser(db);
  const a = db.assessments.find((x) => x.id === assessmentId);
  if (!me || !a || !canEditAssessment(me.user, me.role, a)) return { ok: false, error: "You can’t edit this assessment." };
  if (db.attempts.some((t) => t.assessmentId === a.id && t.submittedAt)) return { ok: false, error: "Students have already submitted this test, so its questions are locked." };
  a.questions = questions;
  write(db);
  return { ok: true, value: true };
}

export function newQuestionId() { return id(); }

export function startAttempt(assessmentId: string): Result<Attempt> {
  const db = read();
  const me = sessionUser(db);
  const a = db.assessments.find((x) => x.id === assessmentId);
  if (!me || !a) return { ok: false, error: "Test not found." };
  if (me.role !== "student" || !isForStudent(a, me.user.id, db.assignments)) return { ok: false, error: "This test isn’t set for you." };
  if (!a.questions.length) return { ok: false, error: "This test doesn’t have any questions yet." };
  if (a.date > new Date().toISOString().slice(0, 10)) return { ok: false, error: "This test opens on its scheduled date." };
  const existing = db.attempts.find((t) => t.assessmentId === a.id && t.studentId === me.user.id);
  if (existing) return { ok: true, value: existing };
  const t: Attempt = { id: id(), institutionId: a.institutionId, assessmentId: a.id, studentId: me.user.id, studentName: me.user.name, startedAt: new Date().toISOString(), answers: {}, scores: {} };
  db.attempts.push(t);
  write(db);
  return { ok: true, value: t };
}

export function saveAnswer(attemptId: string, questionId: string, value: AnswerValue) {
  const db = read();
  const me = sessionUser(db);
  const t = db.attempts.find((x) => x.id === attemptId);
  if (!me || !t || t.studentId !== me.user.id || t.submittedAt) return;
  t.answers[questionId] = value;
  write(db);
}

export function submitAttempt(attemptId: string, reason?: "time-up") {
  const db = read();
  const me = sessionUser(db);
  const t = db.attempts.find((x) => x.id === attemptId);
  const a = t && db.assessments.find((x) => x.id === t.assessmentId);
  if (!me || !t || !a || t.studentId !== me.user.id || t.submittedAt) return;
  t.submittedAt = new Date().toISOString();
  if (reason === "time-up" && a.kind !== "mock") db.incidents.push({ id: id(), institutionId: a.institutionId, assessmentId: a.id, attemptId: t.id, studentId: t.studentId, studentName: t.studentName, type: "time-up", at: t.submittedAt, status: "open" });
  // Objective questions are marked automatically.
  for (const q of a.questions) {
    if (q.type === "short") continue;
    t.scores[q.id] = t.answers[q.id] !== undefined && t.answers[q.id] === q.answer ? q.marks : 0;
  }
  write(db);
}

export function markAnswer(attemptId: string, questionId: string, score: number) {
  const db = read();
  const me = sessionUser(db);
  const t = db.attempts.find((x) => x.id === attemptId);
  const a = t && db.assessments.find((x) => x.id === t.assessmentId);
  const q = a?.questions.find((x) => x.id === questionId);
  if (!me || !t || !a || !q || !canEditAssessment(me.user, me.role, a)) return;
  t.scores[questionId] = Math.max(0, Math.min(q.marks, score));
  write(db);
}

export function publishResults(assessmentId: string, publish = true) {
  const db = read();
  const me = sessionUser(db);
  const a = db.assessments.find((x) => x.id === assessmentId);
  if (!me || !a || !canEditAssessment(me.user, me.role, a)) return;
  a.resultsPublished = publish;
  a.publishedAt = publish ? new Date().toISOString() : undefined;
  a.publishedByName = publish ? me.user.name : undefined;
  write(db);
}

// ---------- Attendance ----------

/** The class teacher of a class (or the general admin) records the register for a day. */
export function saveAttendance(date: string, yearGroup: string, className: string, marks: Record<string, AttendanceMark>): Result<true> {
  const db = read();
  const me = sessionUser(db);
  if (!me) return { ok: false, error: "Sign in first." };
  const isClassTeacher = db.assignments.some((a) => a.kind === "class-teacher" && a.userId === me.user.id && same(a.yearGroup, yearGroup) && same(a.className, className));
  if (!isClassTeacher && !me.user.roles.includes("admin")) return { ok: false, error: "Only this class’s teacher can take its register." };
  const existing = db.attendance.find((r) => r.institutionId === me.user.institutionId && r.date === date && same(r.yearGroup, yearGroup) && same(r.className, className));
  if (existing) { existing.marks = marks; existing.takenBy = me.user.id; existing.takenByName = me.user.name; }
  else db.attendance.push({ id: id(), institutionId: me.user.institutionId, date, yearGroup, className, marks, takenBy: me.user.id, takenByName: me.user.name });
  write(db);
  return { ok: true, value: true };
}

// ---------- Timetables ----------

/** The general admin can edit any class's timetable; a year admin can edit classes in their years. */
function canEditTimetable(db: Db, yearGroup: string) {
  const me = sessionUser(db);
  if (!me) return null;
  if (me.user.roles.includes("admin")) return me;
  if (me.role === "year-admin" && (me.user.yearGroups ?? []).some((y) => same(y, yearGroup))) return me;
  return null;
}

export function saveLesson(input: Omit<Lesson, "id" | "institutionId"> & { id?: string }): Result<Lesson> {
  const db = read();
  const me = canEditTimetable(db, input.yearGroup);
  if (!me) return { ok: false, error: "Only the general admin or this year’s admin can edit this timetable." };
  if (!input.subject.trim() || !input.start || !input.end) return { ok: false, error: "Add a subject, start time and end time." };
  if (input.end <= input.start) return { ok: false, error: "The lesson must end after it starts." };
  const clash = db.lessons.find((l) => l.id !== input.id && l.institutionId === me.user.institutionId && l.day === input.day && l.start < input.end && input.start < l.end &&
    ((same(l.yearGroup, input.yearGroup) && same(l.className, input.className)) || (!!input.teacherId && l.teacherId === input.teacherId)));
  if (clash) return { ok: false, error: same(clash.className, input.className) ? `This class already has ${clash.subject} at ${clash.start}–${clash.end}.` : `That teacher is already teaching ${clash.className} at ${clash.start}–${clash.end}.` };
  const lesson: Lesson = { ...input, id: input.id ?? id(), institutionId: me.user.institutionId, subject: input.subject.trim(), room: input.room?.trim() || undefined, teacherId: input.teacherId || undefined };
  db.lessons = db.lessons.filter((l) => l.id !== lesson.id);
  db.lessons.push(lesson);
  write(db);
  return { ok: true, value: lesson };
}

export function deleteLesson(lessonId: string) {
  const db = read();
  const l = db.lessons.find((x) => x.id === lessonId);
  if (!l || !canEditTimetable(db, l.yearGroup)) return;
  db.lessons = db.lessons.filter((x) => x.id !== lessonId);
  write(db);
}

// ---------- Classwork & assignments ----------

/** Subject teachers set work for classes they teach; class teachers for their own class. */
export function canSetWorkFor(db: Pick<Db, "assignments">, userId: string, yearGroup: string, className: string, subject?: string) {
  return db.assignments.some((a) => a.userId === userId && same(a.yearGroup, yearGroup) && same(a.className, className) &&
    (a.kind === "class-teacher" || (a.kind === "subject-teacher" && (!subject || same(a.subject, subject)))));
}

export function createTask(input: { title: string; instructions: string; subject: string; yearGroup: string; className: string; dueDate: string; maxMarks: number }): Result<AssignmentTask> {
  const db = read();
  const me = sessionUser(db);
  if (!me) return { ok: false, error: "Sign in first." };
  if (!canSetWorkFor(db, me.user.id, input.yearGroup, input.className, input.subject)) return { ok: false, error: "You can only set work for classes (and subjects) you’ve been assigned." };
  const t: AssignmentTask = { id: id(), institutionId: me.user.institutionId, title: input.title.trim(), instructions: input.instructions.trim(), subject: input.subject.trim(), yearGroup: input.yearGroup, className: input.className, dueDate: input.dueDate, maxMarks: input.maxMarks, createdBy: me.user.id, createdByName: me.user.name, createdAt: new Date().toISOString() };
  db.tasks.push(t);
  write(db);
  return { ok: true, value: t };
}

export function deleteTask(taskId: string) {
  const db = read();
  const me = sessionUser(db);
  if (!me) return;
  const t = db.tasks.find((x) => x.id === taskId && x.createdBy === me.user.id);
  if (!t) return;
  db.tasks = db.tasks.filter((x) => x.id !== taskId);
  db.submissions = db.submissions.filter((x) => x.taskId !== taskId);
  write(db);
}

export function submitWork(taskId: string, text: string, link?: string): Result<Submission> {
  const db = read();
  const me = sessionUser(db);
  const t = db.tasks.find((x) => x.id === taskId);
  if (!me || !t || me.role !== "student") return { ok: false, error: "Only students submit work." };
  const place = db.assignments.find((a) => a.kind === "student" && a.userId === me.user.id);
  if (!place || !same(place.yearGroup, t.yearGroup) || !same(place.className, t.className)) return { ok: false, error: "This work isn’t set for your class." };
  if (!text.trim() && !link?.trim()) return { ok: false, error: "Write your answer or add a link." };
  const existing = db.submissions.find((x) => x.taskId === taskId && x.studentId === me.user.id);
  if (existing?.returnedAt) return { ok: false, error: "Your teacher has already marked this work." };
  const now = new Date().toISOString();
  const sub: Submission = { id: existing?.id ?? id(), institutionId: t.institutionId, taskId, studentId: me.user.id, studentName: me.user.name, text: text.trim(), link: link?.trim() || undefined, submittedAt: now, late: now.slice(0, 10) > t.dueDate };
  db.submissions = db.submissions.filter((x) => x.id !== sub.id);
  db.submissions.push(sub);
  write(db);
  return { ok: true, value: sub };
}

export function returnWork(submissionId: string, mark: number, feedback: string) {
  const db = read();
  const me = sessionUser(db);
  const sub = db.submissions.find((x) => x.id === submissionId);
  const t = sub && db.tasks.find((x) => x.id === sub.taskId);
  if (!me || !sub || !t || t.createdBy !== me.user.id) return;
  sub.mark = Math.max(0, Math.min(t.maxMarks, mark));
  sub.feedback = feedback.trim() || undefined;
  sub.returnedAt = new Date().toISOString();
  write(db);
}

// ---------- Finance ----------

export function setCurrency(symbol: string) {
  const db = read();
  const inst = adminInstitution(db);
  if (!inst) return;
  inst.currency = symbol.trim() || "₦";
  write(db);
}

export function createFeeItem(input: { name: string; amount: number; term: string; yearGroup?: string; dueDate?: string }): Result<FeeItem> {
  const db = read();
  const inst = adminInstitution(db);
  if (!inst) return { ok: false, error: "Only a general admin can create fees." };
  if (!input.name.trim() || !(input.amount > 0)) return { ok: false, error: "Add a name and an amount above zero." };
  const f: FeeItem = { id: id(), institutionId: inst.id, name: input.name.trim(), amount: input.amount, term: input.term.trim(), yearGroup: input.yearGroup?.trim() || undefined, dueDate: input.dueDate || undefined, createdAt: new Date().toISOString() };
  db.feeItems.push(f);
  write(db);
  return { ok: true, value: f };
}

export function deleteFeeItem(feeItemId: string): Result<true> {
  const db = read();
  const inst = adminInstitution(db);
  if (!inst) return { ok: false, error: "Only a general admin can remove fees." };
  if (db.payments.some((p) => p.feeItemId === feeItemId)) return { ok: false, error: "Payments have been recorded against this fee, so it can’t be removed." };
  db.feeItems = db.feeItems.filter((f) => !(f.id === feeItemId && f.institutionId === inst.id));
  write(db);
  return { ok: true, value: true };
}

/** Which fees apply to a student: fees for everyone, plus fees for the student's year group. */
export function feesForStudent(feeItems: FeeItem[], assignments: Assignment[], studentId: string) {
  const place = assignments.find((a) => a.kind === "student" && a.userId === studentId);
  return feeItems.filter((f) => !f.yearGroup || (!!place && same(f.yearGroup, place.yearGroup)));
}

/** Methods whose money has to be confirmed before it counts as paid. */
export const PENDING_METHODS: PaymentMethod[] = ["bank-transfer", "mobile-transfer", "cheque"];

/** Records a payment that was made outside A-set (A-set never takes payments). */
export function recordPayment(input: { studentId: string; feeItemId: string; amount: number; method: PaymentMethod; date: string; reference?: string }): Result<Payment> {
  const db = read();
  const inst = adminInstitution(db);
  const admin = currentAdmin(db);
  if (!inst || !admin) return { ok: false, error: "Only a general admin can record payments." };
  if (!(input.amount > 0)) return { ok: false, error: "Enter an amount above zero." };
  const p: Payment = { id: id(), institutionId: inst.id, studentId: input.studentId, feeItemId: input.feeItemId, amount: input.amount, method: input.method, date: input.date, reference: input.reference?.trim() || undefined,
    status: PENDING_METHODS.includes(input.method) ? "pending" : "verified", recordedByName: admin.name, createdAt: new Date().toISOString() };
  db.payments.push(p);
  write(db);
  return { ok: true, value: p };
}

export function verifyPayment(paymentId: string) {
  const db = read();
  const inst = adminInstitution(db);
  const p = inst && db.payments.find((x) => x.id === paymentId && x.institutionId === inst.id);
  if (!p) return;
  p.status = "verified";
  write(db);
}

export function deletePayment(paymentId: string) {
  const db = read();
  const inst = adminInstitution(db);
  if (!inst) return;
  db.payments = db.payments.filter((x) => !(x.id === paymentId && x.institutionId === inst.id));
  write(db);
}

// ---------- Live exams & incidents ----------

/** Logged automatically during exams and school tests (not mocks): focus lost, offline, reconnected, time ran out. */
export function logIncident(attemptId: string, type: IncidentType) {
  const db = read();
  const me = sessionUser(db);
  const t = db.attempts.find((x) => x.id === attemptId);
  const a = t && db.assessments.find((x) => x.id === t.assessmentId);
  if (!me || !t || !a || a.kind === "mock" || t.studentId !== me.user.id) return;
  db.incidents.push({ id: id(), institutionId: a.institutionId, assessmentId: a.id, attemptId, studentId: t.studentId, studentName: t.studentName, type, at: new Date().toISOString(), status: type === "reconnected" ? "resolved" : "open" });
  write(db);
}

export function resolveIncident(incidentId: string, note: string) {
  const db = read();
  const me = sessionUser(db);
  const inc = db.incidents.find((x) => x.id === incidentId);
  const a = inc && db.assessments.find((x) => x.id === inc.assessmentId);
  // The exam board reviews every incident; the subject teacher who set a school test can review its incidents too.
  if (!me || !inc || !a || inc.institutionId !== me.user.institutionId || !(me.role === "exam-board" || (a.kind === "school-test" && a.createdBy === me.user.id))) return;
  inc.status = "resolved";
  inc.note = note.trim() || undefined;
  inc.resolvedByName = me.user.name;
  write(db);
}

// ---------- Developer tools ----------

export const DEMO_PASSWORD = "demo1234";
export const DEMO_ACCOUNTS: { role: Role; name: string; email: string; roles: Role[]; yearGroups?: string[] }[] = [
  { role: "admin", name: "Ada Admin", email: "admin@demo.aset", roles: ["admin"] },
  { role: "year-admin", name: "Yemi Year-Head", email: "year@demo.aset", roles: ["year-admin"], yearGroups: ["Year 10"] },
  { role: "exam-board", name: "Ebun Exams", email: "exams@demo.aset", roles: ["exam-board"] },
  { role: "class-teacher", name: "Chidi Class", email: "class@demo.aset", roles: ["class-teacher", "subject-teacher"] },
  { role: "subject-teacher", name: "Sade Subject", email: "subject@demo.aset", roles: ["subject-teacher"] },
  { role: "student", name: "Tobi Student", email: "student@demo.aset", roles: ["student"] },
];
export const DEMO_INSTITUTION = { code: "AS-DEMO1", teacherCode: "TCH-DEMO01", studentCode: "STU-DEMO01" };

export function loadDemoData() {
  const db = read();
  const old = db.institutions.find((i) => i.code === DEMO_INSTITUTION.code);
  if (old) {
    db.users = db.users.filter((u) => u.institutionId !== old.id);
    db.assessments = db.assessments.filter((x) => x.institutionId !== old.id);
    db.years = db.years.filter((x) => x.institutionId !== old.id);
    db.subjects = db.subjects.filter((x) => x.institutionId !== old.id);
    db.messages = db.messages.filter((x) => x.institutionId !== old.id);
    db.assignments = db.assignments.filter((x) => x.institutionId !== old.id);
    db.attempts = db.attempts.filter((x) => x.institutionId !== old.id);
    db.attendance = db.attendance.filter((x) => x.institutionId !== old.id);
    for (const k of ["lessons", "tasks", "submissions", "feeItems", "payments", "incidents"] as const) (db[k] as { institutionId: string }[]) = (db[k] as { institutionId: string }[]).filter((x) => x.institutionId !== old.id);
    db.institutions = db.institutions.filter((i) => i.id !== old.id);
  }
  const institution: Institution = { id: id(), name: "A-set Demo Academy", currency: "₦", ...DEMO_INSTITUTION, teacherCodeActive: true, studentCodeActive: true, createdAt: new Date().toISOString() };
  db.institutions.push(institution);
  for (const a of DEMO_ACCOUNTS) {
    db.users = db.users.filter((u) => norm(u.email) !== norm(a.email));
    db.users.push({ id: id(), institutionId: institution.id, name: a.name, email: a.email, password: DEMO_PASSWORD, roles: [...a.roles], yearGroups: a.yearGroups ? [...a.yearGroups] : undefined, createdAt: new Date().toISOString() });
  }
  db.years.push({ id: id(), institutionId: institution.id, name: "Year 10", classes: ["10A", "10B"] }, { id: id(), institutionId: institution.id, name: "Year 11", classes: ["11A"] });
  for (const name of ["Mathematics", "English", "Biology"]) db.subjects.push({ id: id(), institutionId: institution.id, name });

  // Extra students (no demo login needed) so registers, rosters and marking have people in them.
  const extra = [["Amaka Obi", "10A"], ["Bayo Ade", "10A"], ["Chioma Eze", "10A"], ["David Musa", "10B"], ["Efe Okoro", "10B"]];
  for (const [name, cls] of extra) {
    const email = name.toLowerCase().replace(" ", ".") + "@demo.aset";
    db.users = db.users.filter((u) => norm(u.email) !== email);
    const u: User = { id: id(), institutionId: institution.id, name, email, password: DEMO_PASSWORD, roles: ["student"], createdAt: new Date().toISOString() };
    db.users.push(u);
    db.assignments.push({ id: id(), institutionId: institution.id, kind: "student", userId: u.id, yearGroup: "Year 10", className: cls });
  }
  const byEmail = (e: string) => db.users.find((u) => u.institutionId === institution.id && u.email === e)!;
  const tobi = byEmail("student@demo.aset"), chidi = byEmail("class@demo.aset"), sade = byEmail("subject@demo.aset");
  db.assignments.push(
    { id: id(), institutionId: institution.id, kind: "student", userId: tobi.id, yearGroup: "Year 10", className: "10A" },
    { id: id(), institutionId: institution.id, kind: "class-teacher", userId: chidi.id, yearGroup: "Year 10", className: "10A" },
    { id: id(), institutionId: institution.id, kind: "subject-teacher", userId: chidi.id, yearGroup: "Year 10", className: "10A", subject: "English" },
    { id: id(), institutionId: institution.id, kind: "subject-teacher", userId: sade.id, yearGroup: "Year 10", className: "10A", subject: "Mathematics" },
    { id: id(), institutionId: institution.id, kind: "subject-teacher", userId: sade.id, yearGroup: "Year 10", className: "10B", subject: "Mathematics" },
  );

  // A ready-to-take school test so the test player can be tried straight away.
  const today = new Date().toISOString().slice(0, 10);
  const q = (type: QuestionType, prompt: string, marks: number, answer: Question["answer"], options?: string[]): Question => ({ id: id(), type, prompt, marks, answer, options });
  db.assessments.push({
    id: id(), institutionId: institution.id, kind: "school-test", title: "Algebra basics", subject: "Mathematics", yearGroup: "Year 10", date: today, durationMins: 20, graded: true,
    status: "filed", createdBy: sade.id, createdByName: sade.name, creatorRole: "subject-teacher", createdAt: new Date().toISOString(),
    questions: [
      q("mcq", "Solve for x: 2x + 6 = 14", 2, 1, ["x = 3", "x = 4", "x = 5", "x = 10"]),
      q("true-false", "(a + b)² = a² + b²", 1, false),
      q("mcq", "What is 3² × 2?", 2, 2, ["12", "15", "18", "36"]),
      q("short", "Explain in one sentence what a variable is.", 3, "A letter or symbol that stands for an unknown or changing number."),
    ],
  });

  // Stage 2 sample data: a 10A timetable, an assignment, fees and payments.
  const L = (day: Weekday, start: string, end: string, subject: string, teacherId?: string, room?: string) => db.lessons.push({ id: id(), institutionId: institution.id, yearGroup: "Year 10", className: "10A", day, start, end, subject, teacherId, room });
  for (const day of [1, 2, 3, 4, 5] as Weekday[]) {
    L(day, "08:30", "09:30", "Mathematics", sade.id, "Room 4");
    L(day, "09:30", "10:30", day % 2 ? "English" : "Biology", day % 2 ? chidi.id : undefined, "Room 2");
  }
  db.lessons.push({ id: id(), institutionId: institution.id, yearGroup: "Year 10", className: "10B", day: 1, start: "10:45", end: "11:45", subject: "Mathematics", teacherId: sade.id, room: "Room 4" });
  const due = new Date(); due.setDate(due.getDate() + 3);
  db.tasks.push({ id: id(), institutionId: institution.id, title: "Linear equations worksheet", instructions: "Solve questions 1–10 on page 42. Show your working.", subject: "Mathematics", yearGroup: "Year 10", className: "10A", dueDate: due.toISOString().slice(0, 10), maxMarks: 10, createdBy: sade.id, createdByName: sade.name, createdAt: new Date().toISOString() });
  const tuition: FeeItem = { id: id(), institutionId: institution.id, name: "Tuition", amount: 150000, term: "First term", createdAt: new Date().toISOString() };
  const lab: FeeItem = { id: id(), institutionId: institution.id, name: "Science lab fee", amount: 20000, term: "First term", yearGroup: "Year 10", createdAt: new Date().toISOString() };
  db.feeItems.push(tuition, lab);
  db.payments.push(
    { id: id(), institutionId: institution.id, studentId: tobi.id, feeItemId: tuition.id, amount: 100000, method: "bank-transfer", date: today, reference: "TRF-2041", status: "pending", recordedByName: "Ada Admin", createdAt: new Date().toISOString() },
    { id: id(), institutionId: institution.id, studentId: byEmail("amaka.obi@demo.aset").id, feeItemId: tuition.id, amount: 150000, method: "cash", date: today, status: "verified", recordedByName: "Ada Admin", createdAt: new Date().toISOString() },
  );

  // Last few school days of attendance for 10A.
  const ids10A = db.assignments.filter((a) => a.kind === "student" && a.institutionId === institution.id && a.className === "10A").map((a) => a.userId);
  for (let back = 1, made = 0; made < 4 && back < 10; back++) {
    const d = new Date(); d.setDate(d.getDate() - back);
    if (d.getDay() === 0 || d.getDay() === 6) continue;
    const marks: Record<string, AttendanceMark> = {};
    ids10A.forEach((uid, i) => { marks[uid] = [[1], [], [1, 2], [3]][made].includes(i) ? "absent" : (i + made) % 4 === 3 ? "late" : "present"; });
    db.attendance.push({ id: id(), institutionId: institution.id, date: d.toISOString().slice(0, 10), yearGroup: "Year 10", className: "10A", marks, takenBy: chidi.id, takenByName: chidi.name });
    made++;
  }
  write(db);
}

/** Developer shortcut: open a workspace as one of the demo accounts without signing in. */
export function devSignInAs(role: Role) {
  const db = read();
  const demo = DEMO_ACCOUNTS.find((a) => a.role === role)!;
  const user = db.users.find((u) => norm(u.email) === demo.email);
  if (!user) return false;
  db.session = { userId: user.id, role };
  write(db);
  return true;
}

export function resetAll() {
  write(empty());
}
