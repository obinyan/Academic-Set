import "server-only";
import { eventVisibleTo, isForStudent, noticeVisibleTo, type Assessment, type Db, type Role, type User } from "@/lib/demo-store";

/*
 * What each person is allowed to receive. The browser only ever gets this filtered copy.
 * Staff get their institution's working data; students and guardians get only what concerns them.
 * Private things (other people's direct messages and notes, access codes, invite codes, students'
 * private mocks, answer keys of tests not yet published) are removed for everyone who shouldn't see them.
 */

const same = (a?: string, b?: string) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();

/** Hide correct answers until results are out (the server marks; the browser never needs them). */
function withoutAnswers(a: Assessment): Assessment {
  return { ...a, questions: a.questions.map(({ answer: _answer, ...q }) => q) };
}

export function visibleTo(db: Db, me: User, role: Role): Db {
  const isAdmin = me.roles.includes("admin");
  const isStudentOnly = me.roles.length === 1 && me.roles[0] === "student";
  const isGuardian = me.roles.length === 1 && me.roles[0] === "guardian";
  const out: Db = { ...db, session: db.session };

  // Always private.
  out.dms = db.dms.filter((m) => m.fromId === me.id || m.toId === me.id);
  out.notes = db.notes.filter((n) => n.userId === me.id);
  out.licenceKeys = isAdmin ? db.licenceKeys : [];
  out.institutions = db.institutions.map((i) => isAdmin ? i : { ...i, teacherCode: "", studentCode: "", licenceKey: undefined });
  out.guardianLinks = db.guardianLinks
    .filter((l) => isAdmin || l.studentId === me.id || l.guardianId === me.id)
    .map((l) => (isAdmin ? l : { ...l, inviteCode: undefined }));
  out.recordRequests = db.recordRequests.filter((r) => isAdmin || r.studentId === me.id);
  // Students' own practice mocks are theirs alone.
  const privateMock = (a: Assessment) => a.kind === "mock" && a.creatorRole === "student" && a.createdBy !== me.id;
  out.assessments = db.assessments.filter((a) => !privateMock(a));
  out.attempts = db.attempts.filter((t) => !db.assessments.some((a) => a.id === t.assessmentId && privateMock(a)));
  // Other people's email addresses are for staff only.
  const strip = (u: User): User => (u.id === me.id || !(isStudentOnly || isGuardian) ? u : { ...u, email: "" });
  out.users = db.users.map(strip);

  // Events and notices meant for other audiences (e.g. staff only).
  out.events = db.events.filter((e) => eventVisibleTo(e, me, db.assignments));
  out.notices = db.notices.filter((n) => noticeVisibleTo(n, me, db.assignments, db.guardianLinks));

  if (isStudentOnly) return forStudent(out, me);
  if (isGuardian) return forGuardian(out, me);
  void role;
  return out;
}

function forStudent(db: Db, me: User): Db {
  const place = db.assignments.find((a) => a.kind === "student" && a.userId === me.id);
  const inMyClass = (y?: string, c?: string) => !!place && same(y, place.yearGroup) && (!c || same(c, place.className));
  const assessments = db.assessments.filter((a) => a.createdBy === me.id || isForStudent(a, me.id, db.assignments))
    .map((a) => (a.createdBy === me.id || a.resultsPublished ? a : withoutAnswers(a)));
  const ids = new Set(assessments.map((a) => a.id));
  const spaces = place ? new Set([`class:${place.yearGroup}:${place.className}`, `students:${place.yearGroup}:${place.className}`, `year:${place.yearGroup}`]) : new Set<string>();
  const groups = db.groups.filter((g) => g.memberIds.includes(me.id));
  const groupIds = new Set(groups.map((g) => g.id));
  return {
    ...db,
    assessments,
    // Marks stay on the server until the results are published (a student's own mock shows straight away).
    attempts: db.attempts.filter((t) => t.studentId === me.id && ids.has(t.assessmentId)).map((t) => {
      const a = assessments.find((x) => x.id === t.assessmentId);
      return a && (a.resultsPublished || a.createdBy === me.id) ? t : { ...t, scores: {} };
    }),
    attendance: db.attendance.filter((r) => !!r.marks[me.id]).map((r) => ({ ...r, marks: { [me.id]: r.marks[me.id] } })),
    submissions: db.submissions.filter((s) => s.studentId === me.id),
    payments: db.payments.filter((p) => p.studentId === me.id),
    incidents: db.incidents.filter((i) => i.studentId === me.id),
    messages: db.messages.filter((m) => [...spaces].some((s) => same(s, m.space))),
    groups,
    groupPosts: db.groupPosts.filter((p) => groupIds.has(p.groupId)),
    tasks: db.tasks.filter((t) => inMyClass(t.yearGroup, t.className)),
    resources: db.resources.filter((r) => r.createdBy === me.id || inMyClass(r.yearGroup, r.className)),
  };
}

function forGuardian(db: Db, me: User): Db {
  const links = db.guardianLinks.filter((l) => l.guardianId === me.id && l.status === "active");
  const kids = new Set(links.map((l) => l.studentId));
  const share = (studentId: string, what: "results" | "attendance" | "fees" | "notices") => links.some((l) => l.studentId === studentId && l.share[what]);
  const places = db.assignments.filter((a) => a.kind === "student" && kids.has(a.userId));
  const teachers = new Set(db.assignments.filter((a) => (a.kind === "class-teacher" || a.kind === "subject-teacher") && places.some((p) => same(p.yearGroup, a.yearGroup) && same(p.className, a.className))).map((a) => a.userId));
  const people = new Set([me.id, ...kids, ...teachers, ...db.users.filter((u) => u.roles.includes("admin")).map((u) => u.id)]);
  const published = db.assessments.filter((a) => a.kind !== "mock" && a.resultsPublished && [...kids].some((k) => share(k, "results") && isForStudent(a, k, db.assignments)));
  const pubIds = new Set(published.map((a) => a.id));
  return {
    ...db,
    users: db.users.filter((u) => people.has(u.id)),
    assignments: db.assignments.filter((a) => people.has(a.userId)),
    assessments: published,
    attempts: db.attempts.filter((t) => kids.has(t.studentId) && pubIds.has(t.assessmentId) && share(t.studentId, "results")),
    attendance: db.attendance.map((r) => ({ ...r, marks: Object.fromEntries(Object.entries(r.marks).filter(([id]) => kids.has(id) && share(id, "attendance"))) })).filter((r) => Object.keys(r.marks).length > 0),
    payments: db.payments.filter((p) => kids.has(p.studentId) && share(p.studentId, "fees")),
    feeItems: [...kids].some((k) => share(k, "fees")) ? db.feeItems : [],
    messages: [], groups: [], groupPosts: [], tasks: [], submissions: [], resources: [], incidents: [], lessons: [], classLeads: [], recordRequests: [],
  };
}
