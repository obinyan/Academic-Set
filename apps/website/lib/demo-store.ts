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
  createdAt: string;
};
export type YearGroup = { id: string; institutionId: string; name: string; classes: string[] };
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
const empty = (): Db => ({ institutions: [], users: [], session: null, assessments: [], years: [], subjects: [], messages: [] });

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
  return { assessments: mine(db.assessments), years: mine(db.years), subjects: mine(db.subjects), messages: mine(db.messages) };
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
    date: input.date, durationMins: input.durationMins,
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
  db.assessments = db.assessments.filter((a) => !(a.id === assessmentId && (a.createdBy === me.user.id || (me.role === "exam-board" && a.kind === "exam" && a.institutionId === me.user.institutionId))));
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
    db.institutions = db.institutions.filter((i) => i.id !== old.id);
  }
  const institution: Institution = { id: id(), name: "A-set Demo Academy", ...DEMO_INSTITUTION, teacherCodeActive: true, studentCodeActive: true, createdAt: new Date().toISOString() };
  db.institutions.push(institution);
  for (const a of DEMO_ACCOUNTS) {
    db.users = db.users.filter((u) => norm(u.email) !== norm(a.email));
    db.users.push({ id: id(), institutionId: institution.id, name: a.name, email: a.email, password: DEMO_PASSWORD, roles: [...a.roles], yearGroups: a.yearGroups ? [...a.yearGroups] : undefined, createdAt: new Date().toISOString() });
  }
  db.years.push({ id: id(), institutionId: institution.id, name: "Year 10", classes: ["10A", "10B"] }, { id: id(), institutionId: institution.id, name: "Year 11", classes: ["11A"] });
  for (const name of ["Mathematics", "English", "Biology"]) db.subjects.push({ id: id(), institutionId: institution.id, name });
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
