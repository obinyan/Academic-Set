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
  yearGroup?: string;
  createdBy?: string;
  createdAt: string;
};

export type Session = { userId: string; role: Role };
type Db = { institutions: Institution[]; users: User[]; session: Session | null };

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
const empty = (): Db => ({ institutions: [], users: [], session: null });

function read(): Db {
  if (typeof window === "undefined") return empty();
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? { ...empty(), ...JSON.parse(raw) } : empty();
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
  const user: User = { id: id(), institutionId: admin.institutionId, name: input.name.trim(), email: input.email.trim(), password, roles: [input.role], yearGroup: input.yearGroup?.trim() || undefined, createdBy: admin.id, createdAt: new Date().toISOString() };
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

export function removeUser(userId: string) {
  const db = read();
  const admin = currentAdmin(db);
  if (!admin || userId === admin.id) return;
  db.users = db.users.filter((u) => !(u.id === userId && u.institutionId === admin.institutionId));
  write(db);
}

// ---------- Developer tools ----------

export const DEMO_PASSWORD = "demo1234";
export const DEMO_ACCOUNTS: { role: Role; name: string; email: string; roles: Role[]; yearGroup?: string }[] = [
  { role: "admin", name: "Ada Admin", email: "admin@demo.aset", roles: ["admin"] },
  { role: "year-admin", name: "Yemi Year-Head", email: "year@demo.aset", roles: ["year-admin"], yearGroup: "Year 10" },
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
    db.institutions = db.institutions.filter((i) => i.id !== old.id);
  }
  const institution: Institution = { id: id(), name: "A-set Demo Academy", ...DEMO_INSTITUTION, teacherCodeActive: true, studentCodeActive: true, createdAt: new Date().toISOString() };
  db.institutions.push(institution);
  for (const a of DEMO_ACCOUNTS) {
    db.users = db.users.filter((u) => norm(u.email) !== norm(a.email));
    db.users.push({ id: id(), institutionId: institution.id, name: a.name, email: a.email, password: DEMO_PASSWORD, roles: [...a.roles], yearGroup: a.yearGroup, createdAt: new Date().toISOString() });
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
