# A-set — Product & Build Guide

> **Living document.** Every change to how A-set works — new features, rule changes, bugs found and fixed — is recorded here. It is the reference for how the product behaves today and the blueprint for building the backend.
>
> Location: `docs/A-SET-PRODUCT-GUIDE.md` · Last updated: **9 Dec 2026** (students-only class spaces, year-wide group projects)

---

## Contents
1. [What A-set is](#1-what-a-set-is)
2. [Roles and who can do what](#2-roles-and-who-can-do-what)
3. [Getting in: sign-up, sign-in, access codes](#3-getting-in-sign-up-sign-in-access-codes)
4. [Tests and exams: the rules](#4-tests-and-exams-the-rules)
5. [Feature flows](#5-feature-flows)
6. [Pages and routes](#6-pages-and-routes)
7. [Project structure](#7-project-structure)
8. [Data model (backend blueprint)](#8-data-model-backend-blueprint)
9. [Backend plan](#9-backend-plan)
10. [Developer tools and testing](#10-developer-tools-and-testing)
11. [Feature status and roadmap](#11-feature-status-and-roadmap)
12. [Change log: decisions, bugs and fixes](#12-change-log-decisions-bugs-and-fixes)

---

## 1. What A-set is

A-set is a **learning platform for educational institutions** — from a small lecture house with two staff and 50 students, to schools and universities with hundreds of students and staff. It connects institution management with students: people, classes, tests and exams, marking and results, attendance, and group spaces.

**Two parts, one Next.js app** (`apps/website`):
- **Public website** — homepage, How it works, Contact & Help, Privacy/Terms/Accessibility.
- **Platform** — sign-up/sign-in and six role workspaces under `/platform/...`.

**Plans (built in Stage 3):** anyone can sign up as an admin and create an institution on the **Standard** plan (smaller institutions — the general admin covers year-group and exam duties). Larger institutions get a **licence key** from A-set that moves them to the **Licensed** plan, unlocking year admins, the exam board, formal exams and live exam monitoring. See §5.12.

Tech: Next.js 16 (App Router, Turbopack), React 19, TypeScript, plain CSS, `lucide-react` icons, pnpm workspace. Deployed on Vercel (Root Directory `apps/website`).

---

## 2. Roles and who can do what

| Role | How they get an account | Main job |
|---|---|---|
| **General admin** | Signs up and creates the institution | Controls everything: access codes, staff accounts, years/classes/subjects, placing people, timetables, finance, settings |
| **Year admin** | Created by the general admin (cannot sign up) | Monitors one year group (more only if the admin grants them); can edit timetables for their years |
| **Exam board** | Created by the general admin (cannot sign up) | Creates and approves exams, monitors every test and exam, watches live exams and reviews incidents, publishes exam results |
| **Class teacher** | Signs up with the teacher access code, picks "Class teacher" | Runs one class: register, roster, class timetable, classwork for their class, class space, mock tests |
| **Subject teacher** | Signs up with the teacher access code, picks "Subject teacher" | Teaches subjects in classes: timetable, classwork, school tests, mocks, marking, publishing results |
| **Student** | Signs up with the student access code | Timetable, classwork, tests, results, attendance, fees, spaces |

**Rules**
- A teacher can be **both** class and subject teacher. From inside their workspace they click "Add … workspace" and can then switch between the two dashboards.
- A **year admin manages one year**. Only the general admin can give them access to more years (Staff accounts → "+ Add year"). The year the login was created for can't be removed.
- **Year admins and the school admin monitor** tests and exams; they don't create or approve them.
- One **class teacher per class**, one class per class teacher.
- A student sits in **one class** at a time.

---

## 3. Getting in: sign-up, sign-in, access codes

**Create account** (`/platform/create-account`) asks "What are you signing up as?"
- **Admin** → institution name + their details → creates the institution, an **institution code** (`AS-XXXXX`), a **teacher access code** (`TCH-XXXXXX`) and a **student access code** (`STU-XXXXXX`).
- **Teacher** → "Class teacher or Subject teacher?" → institution code + teacher access code + details.
- **Student** → institution code + student access code + details.

**Sign in** (`/platform/sign-in`) asks "Who are you signing in as?"
- **Student** · **Teacher** (lands on their class or subject workspace) · **Staff & Admin** (tabs: General admin / Year admin / Exam board).
- Picking an option the account doesn't have → "This account doesn't have access to the option you selected."
- Visiting a workspace while signed out sends you to the right sign-in option (e.g. `/platform/sign-in?as=staff&staffRole=exam-board`).

**Access codes** (admin overview → Institution & access codes): copy, replace with a new code (old one stops working), or turn sign-ups off/on.

**Staff accounts:** the admin creates year admin / exam board logins and is shown a temporary password once to share.

**Passwords:** anyone can change theirs at *Profile & password* (account menu). Forgot password (`/platform/forgot-password`): students, teachers, year admins and exam board ask their general admin, who resets it from Students/Staff and gets a new temporary password. A general admin who is locked out contacts A-set support (email reset comes with the backend).

---

## 4. Tests and exams: the rules

| Type | Who creates it | Approval | Who it's for | Who marks & publishes results |
|---|---|---|---|---|
| **Mock test** | Students, class teachers, subject teachers | None — published straight away | Student's own mock: only them. Teacher's mock: their year/class | Student's own mock: result shown **immediately** on submit. Teacher's mock: the teacher |
| **School test** | **Subject teachers only** | Self-approved by the subject teacher, **filed** with the exam board, year admin and school admin | The year (and class, if set) | The subject teacher who set it |
| **Exam** | **Exam board only** | Goes to the exam board **approval queue**; once approved it's "Confirmed" and on the exam calendar | The year (and class, if set) | The exam board |

- A school test is marked **graded** (counts towards the student's school grade) or **non-graded** (a check on strengths and what to teach next).
- **Who can see what:** students see only tests set for their placed year/class (plus their own mocks). Year admins see school tests and exams for their selected year. The exam board and general admin see all school tests and exams. Mocks are private to their creator (and their students).
- A test **opens on its scheduled date** and needs at least one question before students can start.
- Once a student has submitted, the test's **questions are locked**.
- **Grades:** A ≥ 75%, B ≥ 60%, C ≥ 50%, D ≥ 45%, E ≥ 40%, F below 40%. *(Confirmed 9 Dec 2026. Later this could become a per-institution setting.)*

---

## 5. Feature flows

### 5.1 Placing people (Stage 1)
1. Admin → **Years & classes**: add years (e.g. "Year 10", "JSS 1", "100 Level") and classes ("10A").
2. Admin → **Academics**: add subjects.
3. On a class → **Manage**: set the class teacher, add students (moving a student from another class moves them), assign subject teachers per subject.
4. Admin → **Students**: change any student's class from the Class dropdown.
5. Effects: class teacher sees their roster and register; subject teacher sees "My classes" / "My subjects"; year admin sees year students, classes and teachers; students see tests for their class.

### 5.2 Taking a test (Stage 1)
1. Teacher/exam board/student creates the test (modal) → lands on the **question builder** (`/platform/assessment?id=…&mode=questions`).
2. Question types: **multiple choice** (tick the correct option), **true/false**, **short answer** (with a model answer only markers see). Each has marks. Reorder, delete, save.
3. Student → Assessments → **Start** → "Before you start" (time, questions, marks) → **Start test**.
4. Timer counts down from the duration; answers **save as you go**; leaving the page doesn't stop the timer. **Auto-submits** when time is up. Manual submit asks for confirmation.

### 5.3 Marking and results (Stage 1)
1. On submit, **multiple choice and true/false are marked automatically**.
2. Marker (test creator; exam board for exams) → **Marking & results**: submitted count vs expected students, answers to mark, average, publish state; open each submission, score short answers against the model answer; see who hasn't submitted.
3. **Publish results** (can unpublish). Before publishing, students see "Submitted — results will be published by your teacher / the exam board".
4. Student → **Results**: score, %, grade; open a result to see each question, their answer and the correct answer.
5. Teachers see **To mark** counts and a **marking queue**; admins/year admins/exam board see a **Results** summary (submissions, averages, published or not).

### 5.4 Attendance (Stage 1)
1. Class teacher → **Attendance** → **Take the register**: pick a date (today by default, no future dates), mark each student **Present / Late / Absent** (or "Mark all present"), save. Re-saving a date updates it.
2. **Late counts as attending.** Rates = (present + late) ÷ marks recorded.
3. Charts cover the **last 5 school days** (weekdays): class (class teacher), by class (year admin), institution (admin). Rates by year group (admin) and by class (year admin).
4. **Follow-ups:** students absent 2+ of the last 5 school days.
5. Students see their own attendance (My timetable → My attendance).
6. The general admin can also save a register (for cover).

### 5.5 Timetables (Stage 2)
1. General admin → **Academics → Timetables** (year admin → **Academics**, own years only): pick a class, **Add lesson** (day Mon–Fri, start, end, subject, teacher, room). Click a lesson to edit or delete it.
2. **Clashes are blocked**: a class can't have two lessons at the same time, and a teacher can't teach two classes at the same time.
3. The teacher list shows who is assigned to that class/subject first ("teaches this"), and the class teacher.
4. Views: students → My timetable and **Today's lessons** on their home page; subject teachers → Timetable and **Today's classes** (with a "Now" marker); class teachers → My class → Class timetable.

### 5.6 Classwork & assignments (Stage 2)
1. **Who sets work:** subject teachers for classes/subjects they're assigned; class teachers for their own class. → Classwork → **Set classwork** (class, title, instructions, subject, due date, marks).
2. Students → **Assignments**: status To do / Submitted / Submitted late / Overdue / Marked. Open → write an answer and/or paste a link → Submit. Can resubmit until it's marked. **Late work is accepted but flagged.** (File uploads come with the backend.)
3. Teacher → Classwork → Open: each submission (late flag, text, link), give a mark and feedback → **Return to student**. Shows who hasn't submitted. "Submissions to return" counter.
4. Student sees the mark and feedback.

### 5.7 Finance (Stage 2)
**Rule: A-set never takes payments.** For privacy and security, money is always paid **outside** the platform (bank transfer, mobile transfer, cheque, cash, card/POS). A-set only **records** payments and shows balances.

1. General admin → **Finance → Fees → Add fee**: name, amount, term, applies to **all students or one year group**, optional due date. A fee with payments can't be removed.
2. **Student balances** (admin sees every student): billed (fees that apply to them), paid (verified), pending, balance. **Record a payment** the student has already made outside A-set: fee, amount (defaults to what's left on that fee), date, method (cash / bank transfer / mobile transfer / cheque / card (POS) / other), reference.
3. **Bank transfers, mobile transfers and cheques are saved as pending** until the admin clicks **Verify** (money arrived / cheque cleared). Cash and card are verified straight away. Only verified payments count as paid. "Payments to verify" also shows on the admin overview under Needs attention.
4. Students → **Fees** (parents/guardians may view this with the student): total, paid (confirmed), being checked, balance, status per fee, and every recorded payment with its status.
5. Currency symbol is set in **Settings** (default ₦).

### 5.8 Live monitoring & incidents (Stage 2)
1. **Live monitoring** (exam board) shows confirmed exams **and school tests on their day** (or with a candidate still in progress): candidates expected, in progress, submitted, open incidents, and per candidate: status, time left, questions answered, flags. Updates every few seconds.
2. **Incidents are logged automatically during exams and school tests — never mocks** (a mock is practice, not monitored): leaving the test screen (switching tab/window), going offline, reconnecting (logged as already resolved), and time running out (auto-submitted). Students see a warning that the exam/test is monitored.
3. Exam board → **Incidents** → **Review** → optional note → **Resolve** (all incidents). The subject teacher who set a school test also sees and can resolve its incidents (Results page). Open incidents are counted on the exam board overview.
4. Limitation until the backend: progress only syncs within one browser; cross-device real-time comes with the backend.

### 5.9 Reports (Stage 3)
Every report can be **printed** (opens a clean print window with the institution name and date) or **downloaded as CSV** (opens in Excel or Google Sheets). Official reports use **published** results only; mocks are never included.

| Who | Reports |
|---|---|
| General admin | Attendance (any date range, every student), Assessment summary (every school test & confirmed exam: submissions, average, A–F spread, published?), Results (per student per subject), Student report card (any student), Staff, Finance (with totals) |
| Year admin | Year attendance, Year results, Report card (students in the selected year) |
| Exam board | Exam summary, Exam results, Incidents |
| Class teacher | Class attendance, Class results, Report card (their class) |
| Subject teacher | Results report for tests they set (Results page) |
| Student | Their own report card (Results page) |

**Report card:** class, overall average and grade, attendance %, and per subject the assessments, average and grade.

### 5.10 Direct messages (Stage 3)
One-to-one conversations, separate from the group Spaces. **Who can message whom:**
- Staff ↔ any staff member.
- General admin ↔ anyone.
- Teachers ↔ students they teach (class teacher of their class, or subject teacher of one of their classes); students ↔ those teachers.
- **Students cannot privately message other students** (they use the student space).

Messages page: conversation list with unread counts, **New message** (only shows people you're allowed to message), thread with "Read" receipts. Unread messages also appear in the notification bell. Staff Messages pages also include the Staff room.

### 5.11 Resources & study notes (Stage 3)
- Teachers → **Resources** → **Share a resource** with a class they teach (subject teachers: assigned class/subject; class teachers: their class): title, description, optional link. File uploads come with the backend.
- Students → **Resources**: materials shared with their class, plus **My study notes** (create, edit, delete — private to the student). The student home shows recent notes and shared materials (replacing the old "Group projects" placeholder).

### 5.13 Spaces: class and year chat rooms
Each student has three spaces:
- **Class space** — one per class, shared by the **class teacher and the students** in that class (`class:<year>:<class>`).
- **Students' space** — one per class for **students only** (`students:<year>:<class>`). Teachers can't see it. It is moderated by the **class president**, a student appointed by the class teacher (My class → Class president), who can remove messages; their messages show a "Class president" badge. The **general admin** can review and remove messages in any class's students' space (Students → Students' spaces (oversight)).
- **Year space** — one per year group for its students (`year:<year>`). The year admin can **monitor** it (view only) from their Spaces page.
- Staff spaces: Staff room (all staff), Year team (year admin), Exam team (exam board), Teachers' space (subject teachers).
- Spaces follow the community guidelines and are monitored by the institution.

### 5.14 Groups: group study & group projects
Private group pages with a **timeline**. When the timeline ends the page **locks automatically and moves to the archive**: members can still read it, nobody can post or submit, and it is **never deleted**.

| | Group study | Group project |
|---|---|---|
| Who creates | **Any student** (no permission needed) | **A teacher** who teaches in that year (subject teacher for a subject they teach there; class teacher of a class in that year) |
| Members | The creator plus at least one classmate from **their year** (minimum 2 students) | At least 2 students **from the same year** — they can be in different classes |
| Timeline | 24 hours, 3 days, 1 week, 2 weeks, 1 month, or full session | Same options |
| Page | Discussion (chat) + Shared notes board | Brief + Discussion + Shared notes + **Group submission** (any member submits for the group; resubmit until marked) → teacher marks with feedback |
| Who can see it | Members only (+ general admin for oversight) | Members + the teacher who set it (+ general admin for oversight) |

- **Full session** ends on the institution's session end date (Settings → "Session ends on"; default 31 July).
- Students: sidebar → **Groups** (Active and Archive), and "Group study & projects" on their home page. Teachers: sidebar → **Group projects**. General admin: Students → **Groups (oversight)** to open any group read-only. Year admins and the exam board can't open groups.
- Group pages show a notice that groups follow the community guidelines and may be reviewed.

### 5.12 Plans & licence keys (Stage 3)
| Feature | Standard | Licensed |
|---|---|---|
| General admin, subject teachers, class teachers, students | ✓ | ✓ |
| Mocks, school tests, marking, results, attendance, timetables, classwork, resources, messages, finance records, reports | ✓ | ✓ |
| Year admins | — | ✓ |
| Exam board (formal exams, approvals, exam results) | — | ✓ |
| Live exam monitoring | — | ✓ |

- New admins start on **Standard**, or enter a **licence key** at sign-up (optional field) to start **Licensed**.
- Admin → **Settings → Plan & licence**: current plan, feature table, **Apply key** to upgrade.
- On Standard, "Create staff account" (year admins/exam board) shows a lock explaining the Licensed plan; creating exams is blocked.
- **Licence keys** look like `ASET-XXXX-XXXX-XXXX`, are issued by A-set, and can be used by one institution. Until A-set has an owner console, keys are issued on the developer page `/dev`.
- Institutions created before plans existed are treated as Licensed. The demo institution is Licensed.

---

## 6. Pages and routes

**Website:** `/`, `/how-it-works`, `/contact`, `/privacy`, `/terms`, `/accessibility`

**Access:** `/platform/sign-in`, `/platform/create-account`, `/platform/forgot-password` (`/platform` redirects to create-account)

**Workspaces** (overview at `/platform/<role>`, sections at `/platform/<role>/<section>`):

| Role (path) | Sections |
|---|---|
| General admin (`admin`) | students, staff, years-classes, academics, attendance, finance, assessments, reports, messages, settings, profile |
| Year admin (`year-admin`) | students, staff, attendance, academics, assessments, calendar, messages, reports, spaces, profile |
| Exam board (`exam-board`) | calendar, papers, school-tests, candidates, live, incidents, results, reports, messages, spaces, profile |
| Class teacher (`class-teacher`) | my-class, attendance, classwork, groups, spaces, assessments, resources, messages, reports, profile |
| Subject teacher (`subject-teacher`) | subjects, classes, timetable, classwork, groups, assessments, results, resources, messages, spaces, profile |
| Student (`student`) | timetable, subjects, assignments, assessments, results, resources, spaces, groups, messages, fees, profile, help |

**One page for every test:** `/platform/assessment?id=<id>&mode=questions|marking|take|result` — shown inside the signed-in person's own workspace.

**One page for every group:** `/platform/group?id=<id>`.

**Developer only:** `/dev`.

---

## 7. Project structure

```
apps/website/
  app/
    page.tsx, how-it-works/, contact/, privacy/, terms/, accessibility/, legal-page.tsx
    layout.tsx + *.css            (globals, platform, platform-roles, access.css = all new platform UI)
    dev/                          developer tools page
    platform/
      layout.tsx                  adds the DEV navigator when dev tools are on
      sign-in/, create-account/, forgot-password/
      admin/ year-admin/ exam-board/ class-teacher/ subject-teacher/ student/
        page.tsx                  the overview (matches the designs)
        [section]/page.tsx        every sidebar section (rendered from workspaces.tsx)
      assessment/                 question builder / test player / marking / result
      _components/
        workspaces.tsx            ★ sidebar nav + content of every section page
        section-page.tsx          renders a section from workspaces.tsx
        role-dashboard.tsx        shared workspace layout (sidebar, header, panels, empty states)
        session.tsx               session hook, access gate, user menu, class/subject switch, year selector
        base.tsx                  shared data hook (useContent), Modal, Empty
        tools.tsx                 tests list/create, counts, calendars, activity, notifications, spaces, years/classes, subjects, people, settings
        people-tools.tsx          placing people (class manager, rosters, my classes/subjects, year lists)
        test-tools.tsx            question builder, test player, marking, results
        attendance-tools.tsx      register, charts, rates, follow-ups
        timetable-tools.tsx       timetable editor, weekly views, today's lessons
        classwork-tools.tsx       set work, submit, mark & return
        finance-tools.tsx         fees, balances, payments, verification, student fees
        live-tools.tsx            live exam monitoring, incidents
        report-tools.tsx          reports, report cards, print & CSV
        message-tools.tsx         direct messages
        resource-tools.tsx        shared resources, study notes
        plan-tools.tsx            plans, licence keys, feature locks
        group-tools.tsx           group study, group projects, class & year spaces
      group/                      the group page
        dev-navigator.tsx         floating DEV button
  lib/
    demo-store.ts                 ★ TEMPORARY data layer (browser localStorage) — every rule above lives here
    dev-flag.ts                   when developer tools are on
archive/platform/                 old standalone app, kept for reference only
docs/A-SET-PRODUCT-GUIDE.md       this document
```

**Pattern:** pages are server components; anything that reads data is a client component that reads `lib/demo-store.ts`. When the backend arrives, `demo-store.ts` is replaced by API calls with the **same function names**, so pages barely change.

---

## 8. Data model (backend blueprint)

Mirrors `lib/demo-store.ts`. Every record belongs to an `institutionId` (multi-tenant).

| Entity | Fields | Notes |
|---|---|---|
| **Institution** | id, name, code, teacherCode, studentCode, teacherCodeActive, studentCodeActive, createdAt | Later: licence key / plan |
| **User** | id, institutionId, name, email, passwordHash, roles[], yearGroups[] (year admins), createdBy, createdAt | Roles: admin, year-admin, exam-board, class-teacher, subject-teacher, student. A teacher can hold both teacher roles |
| **Session** | userId, activeRole | Active role = which workspace is open |
| **YearGroup** | id, institutionId, name, classes[] | Backend: normalise to `Class { id, yearGroupId, name }` |
| **Subject** | id, institutionId, name | |
| **Assignment** (placing people) | id, institutionId, kind (student / class-teacher / subject-teacher), userId, yearGroup, className, subject? | Unique: one student placement per student; one class teacher per class and one class per class teacher |
| **Assessment** | id, institutionId, kind (mock / school-test / exam), title, subject, yearGroup, className?, date, durationMins, graded, status (published / filed / in-review / approved), createdBy, createdByName, creatorRole, approvedByName, questions[], resultsPublished, publishedAt, publishedByName, createdAt | Backend: questions in their own table |
| **Question** | id, type (mcq / true-false / short), prompt, options[], answer, marks | `answer`: option index, true/false, or model answer text. **Never send answers to students before they submit** |
| **Attempt** | id, assessmentId, studentId, studentName, startedAt, submittedAt, answers{questionId: value}, scores{questionId: marks} | Unique per student per assessment |
| **AttendanceRecord** | id, institutionId, date, yearGroup, className, marks{studentId: present/late/absent}, takenBy, takenByName | Unique per class per date |
| **SpaceMessage** | id, institutionId, space, userId, userName, text, createdAt | Spaces: class-space, staff-room, year-team, exam-team, teachers, student-space |
| **Lesson** (timetable) | id, institutionId, yearGroup, className, day (1–5), start, end, subject, teacherId?, room? | No overlap per class, no overlap per teacher |
| **AssignmentTask** (classwork) | id, institutionId, title, instructions, subject, yearGroup, className, dueDate, maxMarks, createdBy, createdByName, createdAt | |
| **Submission** | id, taskId, studentId, studentName, text, link?, submittedAt, late, mark?, feedback?, returnedAt? | One per student per task; locked once returned. Backend: add file attachments |
| **FeeItem** | id, institutionId, name, amount, term, yearGroup? (empty = all students), dueDate?, createdAt | |
| **Payment** (record only) | id, institutionId, studentId, feeItemId, amount, method (cash/bank-transfer/mobile-transfer/cheque/card/other), date, reference?, status (verified/pending), recordedByName, createdAt | A record of money paid outside A-set. Transfers and cheques start pending |
| **Incident** | id, assessmentId, attemptId, studentId, studentName, type (focus-lost/offline/reconnected/time-up), at, status (open/resolved), note?, resolvedByName? | Exams and school tests (never mocks) |
| Institution.**currency** | symbol, default ₦ | |
| Institution.**plan**, **licenceKey** | standard / licensed; the key used | Missing plan = licensed (older institutions) |
| **LicenceKey** | key, label, createdAt, usedBy (institutionId)?, usedAt? | Global (A-set side), single use |
| **DirectMessage** | id, institutionId, fromId, toId, text, createdAt, readAt? | Rules in canMessage() |
| **Resource** | id, institutionId, title, description, link?, subject, yearGroup, className?, createdBy, createdByName, createdAt | Backend: file attachments |
| **StudyNote** | id, institutionId, userId, title, body, updatedAt | Private to its owner |
| **Group** | id, institutionId, kind (study/project), title, purpose, memberIds[], createdBy, createdByName, creatorRole, yearGroup, className?, subject?, duration, startsAt, endsAt, maxMarks?, submission?{text, link?, submittedAt, submittedById, submittedByName}, mark?, feedback?, returnedAt? | Active while now < endsAt, then archived read-only; never deleted. Backend: lock enforced on the server |
| **GroupPost** | id, groupId, kind (message/note), userId, userName, text, createdAt | |
| Institution.**sessionEnd** | date | "Full session" groups end here |
| **ClassLead** | id, institutionId, yearGroup, className, presidentId, appointedBy, appointedAt | One class president per class; moderates the students' space |

---

## 9. Backend plan

To be built after all front-end stages are complete and tested.

- **Database:** PostgreSQL (e.g. Supabase or Neon) with the tables above. Row-level rule: every query is filtered by the signed-in user's `institutionId`.
- **Auth:** email + password (hashed), institution code at sign-in, role checks on every request, password reset by email, temporary passwords for staff created by the admin (force change on first sign-in).
- **Server-side enforcement of every rule in §2 and §4** (who can create, approve, mark, publish, see). The front end currently enforces them in `demo-store.ts`; the backend must re-check all of them.
- **Tests:** serve questions **without answers** to students; mark on the server; time limits enforced on the server (`startedAt + duration`).
- **Real-time:** live exam monitoring and incidents must sync across devices (websockets / realtime subscriptions); also notifications and spaces.
- **Files:** uploads for classwork submissions and resources (object storage).
- **Payments: none.** A-set will **not** integrate a payment gateway or hold card/bank details (privacy & security decision). It stores payment *records* only; possible later additions are printable receipts and statements.
- **Email:** contact/demo forms, password reset, result notifications.
- **Licensing:** an A-set owner console to issue/revoke licence keys and manage institutions' plans; enforce plan features on the server.
- **Messaging privacy:** enforce canMessage() on the server; consider safeguarding (admin oversight of student ↔ teacher messages) before launch.
- **Route protection:** move the access gate from the browser to Next.js middleware once real sessions exist.

---

## 10. Developer tools and testing

- **Local:** `pnpm install` then `pnpm dev` in the project root → http://localhost:3000/dev. (Windows PowerShell may need `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once.)
- `/dev`: links to every page, **Load demo institution** (A-set Demo Academy: one account per role, password `demo1234`, institution code `AS-DEMO1`, teacher code `TCH-DEMO01`, student code `STU-DEMO01`, Year 10 with 10A/10B, Year 11, three subjects, six placed students, a ready-to-take "Algebra basics" school test, and recent 10A attendance) and **Open as** any role.
- Floating **DEV** button on platform pages; workspaces open without signing in (yellow banner).
- **On a deployed site** these are off. An optional switch exists (environment variable `NEXT_PUBLIC_ASET_DEV_TOOLS=true`, then redeploy) but it is **not used**: by decision, all checking and testing is done locally and the live Vercel site behaves like production (sign-in required).
- All data is in the browser (localStorage key `aset-demo-db-v1`). Each browser has its own data. "Clear all sample data" on `/dev` resets it.
- Build: `pnpm build` (type-check then Next build). Vercel builds from `main`.

---

## 11. Feature status and roadmap

**Built (front end, sample data) — all three stages complete:** website pages; role-based sign-up/sign-in with access codes; staff account creation; year access grants; class/subject teacher switch; all six workspaces and every sidebar page; mocks, school tests, exams and exam approval; years, classes, subjects; spaces (group chat); notifications; profile & password; admin password reset; forgot password guidance; placing people; question builder; test player with timer; auto + manual marking; publishing results; student results; attendance register, charts and rates; **timetables; classwork & assignments; finance (fees, payments, verification, student fees); live exam monitoring and incidents; **reports & report cards (print + CSV); direct messages; resources & study notes; Standard/Licensed plans with licence keys.**

**Front-end build plan (three stages, each pushed and tested):**
- **Stage 1 — done (9 Dec 2026):** taking a test · marking and results · attendance · placing people
- **Stage 2 — done (9 Dec 2026):** timetables · classwork & assignments · finance · live exam monitoring & incidents
- **Stage 3 — done (9 Dec 2026):** reports · direct messages · resources · licence keys & feature tiers
- **Added after Stage 3 (9 Dec 2026):** group study & group projects; spaces scoped per class and per year
- **Next:** full test pass by the owner, then the backend (§9).

**Still shown as empty / not working until later:** search bars, contact/demo form sending, legal page text, "This week" dropdowns on charts, file uploads, cross-device live updates.

---

## 12. Change log: decisions, bugs and fixes

Newest first.

### 9 Dec 2026 — Students' spaces and year-wide group projects
- **Added** a students-only space per class (no teachers), moderated by a **class president** the class teacher appoints; the president can remove messages; the general admin can review/remove (Students → Students' spaces (oversight)). Students now have Class space, Students' space and Year space; the student home shows Class space and Students' space.
- **Changed:** group project members can come from **any class in the same year** (not only one class). Teachers choose a year (and subject) when assigning. Projects with mixed classes show "Year 10 (mixed classes)".
- **Confirmed:** study group members from the creator's year; only the general admin and the project's teacher (besides members) can look inside groups; legacy institutions count as Licensed.

### 9 Dec 2026 — Groups, and spaces per class/year
- **Added** group study (any student, ≥2 students from their year) and group projects (assigned by teachers to ≥2 students in a class), each with a timeline (24h, 3 days, 1 week, 2 weeks, 1 month, full session), a private page (discussion, shared notes, project brief and group submission), **automatic lock and archive** when the timeline ends, and **no deletion** (see §5.14). New sidebar items: Groups (students), Group projects (teachers); admin oversight on Students; session end date in Settings. The student home's group card is back ("Group study & projects").
- **Bug fixed (privacy):** every class shared **one** class space and every student shared **one** student space. Spaces are now one per class (class teacher + its students) and one per year (its students; year admin can monitor). Messages posted before this fix stay in the old shared space and no longer appear.
- **Confirmed:** students can't privately message students; licence keys single-use; reports use published results only.
- **Decision (assumption, confirm):** study group members must be from the creator's year; group projects must be from one class; general admin can view any group, the project's teacher can view their project; year admins and exam board can't open groups.
- **Resolved:** institutions created before plans existed count as Licensed (kept as built).

### 9 Dec 2026 — Stage 3 features
- **Added** reports & report cards, direct messages, resources & study notes, Standard/Licensed plans with licence keys (see §5.9–5.12). New sidebar items: Resources (class & subject teachers), Messages (exam board). Student home: "Group projects" placeholder replaced by teachers' shared resources; study notes now real.
- **Decisions (to confirm):** messaging rules (students can't privately message students); Standard = admin + teachers + students, Licensed adds year admins, exam board, exams and live exam monitoring; licence keys single-use; older institutions treated as Licensed; reports use published results only.
- **Bug fixed:** printing a report printed a blank page (panels' `backdrop-filter` broke the print positioning). Reports now print from their own clean window.
- **Bug fixed:** report pages rebuilt themselves on load (React hydration mismatch) because the "Generated at" time differed between server and browser.
- **Fixed:** lock message grammar ("…is part of" → "Licensed plan only").

### 9 Dec 2026 — Corrections after Stage 2
- **Decision:** payments are **never made through A-set** — only recorded. Wording changed throughout ("Record a payment", "Payment records", student note). Added **mobile transfer** and **cheque** methods; transfers and cheques are pending until verified. Backend plan no longer includes a payment gateway.
- **Students see their balance** and every recorded payment (guardians may view with them); the admin sees all balances and pending payments.
- **Changed:** incident logging now covers **exams and school tests**, not mocks. Live monitoring includes school tests on their day. The subject teacher who set a school test can review its incidents. Incident label is now "Left the test screen".
- **Confirmed:** year admins edit timetables for their own years; class teachers set classwork for their own class; late work accepted but flagged.

### 9 Dec 2026 — Stage 2 features
- **Added** timetables, classwork & assignments, finance, live exam monitoring & incidents (see §5.5–5.8). Student sidebar gains **Fees**. Settings gains the currency symbol. Exam board "Open monitoring" now works.
- **Decisions:** admin builds timetables and year admins can edit their own years; subject teachers set work for assigned classes/subjects and class teachers for their own class; late classwork accepted but flagged; fees for all students or one year group; currency ₦ by default. (Incidents initially exams only — extended to school tests, see corrections above.)
- **Bug fixed:** the Record payment form opened before the fee list loaded, so no fee was selected and the amount was blank — the payment couldn't be saved. It now falls back to the first fee.
- **Bug fixed:** blocks marked full-width on section pages (e.g. timetables, finance tables, live monitoring) only took half the width. Present since the section pages were added; now full width.
- **Demo data** now includes a 10A timetable, a Maths worksheet, tuition and lab fees, and two payments (one pending).

### 9 Dec 2026 — Decisions confirmed after Stage 1
- **Confirmed:** school test results are published by the subject teacher who set them; exam results by the exam board; a student's own mock shows its result immediately; late counts as attending.
- **Changed:** grade A now starts at **75%** (was 70%). B ≥ 60, C ≥ 50, D ≥ 45, E ≥ 40, F < 40 unchanged.
- **Decision:** testing is done locally only; the dev-tools switch for the live site will not be turned on.
- **Searched for the earlier documentation file** in `Academic-Set/builds` and `Academic-Set/backup builds`: none exists (only older README files, summarised under "Before 8 Dec 2026"). This guide is the documentation from now on.

### 9 Dec 2026 — Stage 1 features
- **Added** placing people, question builder, test player, marking & results, attendance (see §5).
- **Added** `NEXT_PUBLIC_ASET_DEV_TOOLS` so developer tools can be switched on for a deployed site. *Why:* on Vercel the workspaces correctly require sign-in, which made testing there hard.
- **Decision (confirmed later the same day):** who publishes results, immediate results for a student's own mock, late counts as attending. Grade scale initially A ≥ 70 (changed to 75).
- **Bug fixed:** the "Register saved" message disappeared instantly because reloading the saved register also cleared the message.
- **Fixed:** attendance chart axis showed odd values (93%, 85%…); now uses round steps.
- **Note:** the earlier documentation file couldn't be located at first; this guide was rebuilt from the code and conversation history.

### 9 Dec 2026 — Navigation and UI completion
- **Added** a page for every sidebar item (config-driven `workspaces.tsx` + `[section]` routes), working mocks/school tests/exams, years/classes/subjects, spaces, notifications, profile, admin password reset, forgot password, Privacy/Terms/Accessibility.
- **Bug fixed:** pop-up forms were trapped inside their panel (panels use `backdrop-filter`, which traps fixed-position children), so the exam board's form submit button was covered. Pop-ups now render at the top of the page (React portal).
- **Fixed:** 30 dead sidebar links, dead "Forgot password", footer Privacy/Accessibility links, inert notification bell and class space send button.

### 9 Dec 2026 — Designs for admin, year admin, exam board
- **Rebuilt** the three pages to follow the supplied designs (all sections present, empty until data exists).
- **Rule:** mocks — anyone; school tests — subject teachers (graded/non-graded, self-approved, filed with exam board, year admin and admin); exams — exam board only. Year admin and admin monitor only. *(Design said "awaiting year-head approval"; changed to match the rule.)*
- **Rule:** one year per year admin; extra years only from the general admin.
- **Bug fixed:** in development a year admin previewing a teacher page could add a teacher workspace to their own account.

### 8 Dec 2026 — Role-based access
- **Added** sign-up/sign-in role pickers, access codes, staff accounts, admin/year admin/exam board pages, class ↔ subject teacher switch, developer tools.
- **Decision:** anyone can sign up as an admin for now; licence keys for large institutions later.
- **Bug fixed:** the access gate re-saved the session in an endless loop.
- **Cleanup:** old `apps/platform` app archived to `archive/platform`; `*.tsbuildinfo` added to `.gitignore`.

### Before 8 Dec 2026 (previous agent)
Reconstructed from the older copies in `Academic-Set/backup builds/build 1` and `Academic-Set/builds`:
- **Build 1** (`backup builds/build 1`): pnpm monorepo with only the public website in `apps/website` — homepage, How A-set Works, Contact & Help, with generated learning photos in `public/images`. The platform was planned as a separate app.
- **Builds** (`builds`): the platform entry screens moved into the same Next.js app and Vercel project (Root Directory `apps/website`): `/platform` (account creation), `/platform/sign-in`, `/platform/create-account` (invitation-based), `/platform/student` (dashboard preview), plus class/subject teacher dashboard shells. Sign-in opened the student dashboard without checking credentials. A separate `apps/platform` app also existed and was later archived.
- **build2** (current): continued from "builds"; the work from 8 Dec onwards is logged above.
