"use client";
import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Building2, Eye, EyeOff, GraduationCap, LockKeyhole, Mail, ShieldCheck, UsersRound, HeartHandshake } from "lucide-react";
import { ROLE_HOME, signIn, type Role, type SignInGroup , serverAction } from "@/lib/store";
import { OrDivider, PLUGNET_MESSAGES, PlugnetButton } from "../plugnet-button";

const GROUPS: { key: SignInGroup; title: string; copy: string; icon: typeof GraduationCap }[] = [
  { key: "student", title: "Student", copy: "Learners and course participants", icon: GraduationCap },
  { key: "teacher", title: "Teacher", copy: "Class and subject teachers", icon: UsersRound },
  { key: "staff", title: "Staff & Admin", copy: "Admin, year admin and exam board", icon: ShieldCheck },
  { key: "guardian", title: "Parent/guardian", copy: "Follow your child’s progress", icon: HeartHandshake },
];

const STAFF_ROLES: { role: Role; label: string }[] = [
  { role: "admin", label: "General admin" },
  { role: "year-admin", label: "Year admin" },
  { role: "exam-board", label: "Exam board" },
];

const isGroup = (v: string | null): v is SignInGroup => v === "student" || v === "teacher" || v === "staff" || v === "guardian";

export default function SignInForm({ plugnet = false }: { plugnet?: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const initialGroup = params.get("as");
  const initialStaff = STAFF_ROLES.find((s) => s.role === params.get("staffRole"))?.role ?? "admin";

  const [group, setGroup] = useState<SignInGroup | null>(isGroup(initialGroup) ? initialGroup : null);
  const [staffRole, setStaffRole] = useState<Role>(initialStaff);
  const [show, setShow] = useState(false);
  const [error, setError] = useState(PLUGNET_MESSAGES[params.get("plugnet") ?? ""] ?? "");

  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !group || !event.currentTarget.reportValidity()) return;
    const data = new FormData(event.currentTarget);
    setBusy(true);
    const result = await serverAction<ReturnType<typeof signIn>>("signIn", {
      group,
      staffRole,
      institutionCode: String(data.get("institution")),
      email: String(data.get("email")),
      password: String(data.get("password")),
    });
    setBusy(false);
    if (!result.ok) return setError(result.error);
    router.push(ROLE_HOME[result.value]);
  }

  if (!group) {
    return <div className="access-step">
      {error && <p className="auth-status access-notice" role="alert">{error}</p>}
      <p className="access-question">Who are you signing in as?</p>
      <div className="access-picker four">
        {GROUPS.map(({ key, title, copy, icon: Icon }) => <button type="button" key={key} className="access-card" onClick={() => { setGroup(key); setError(""); }}>
          <span className="access-card-icon"><Icon /></span><b>{title}</b><small>{copy}</small>
        </button>)}
      </div>
    </div>;
  }

  const current = GROUPS.find((g) => g.key === group)!;
  return <form className="auth-form" onSubmit={submit}>
    <div className="access-selected">
      <button type="button" className="access-back" onClick={() => { setGroup(null); setError(""); }}><ArrowLeft /> Change</button>
      <span><current.icon /> Signing in as <b>{current.title}</b></span>
    </div>

    {group === "staff" && <div className="access-segment" role="radiogroup" aria-label="Staff role">
      {STAFF_ROLES.map((s) => <button type="button" role="radio" aria-checked={staffRole === s.role} key={s.role} className={staffRole === s.role ? "active" : ""} onClick={() => setStaffRole(s.role)}>{s.label}</button>)}
    </div>}

    {plugnet && <>
      <PlugnetButton href={`/api/plugnet/start?intent=signin&as=${group}${group === "staff" ? `&staffRole=${staffRole}` : ""}`} />
      <OrDivider text="or use your A-set password" />
    </>}

    <label>Institution code<span className="auth-input"><Building2 /><input name="institution" placeholder="e.g. AS-7K2QD" autoComplete="organization" required /></span></label>
    <label>Email<span className="auth-input"><Mail /><input name="email" type="email" placeholder="Enter your email" autoComplete="username" required /></span></label>
    <label>Password<span className="auth-input"><LockKeyhole /><input name="password" type={show ? "text" : "password"} placeholder="Enter your password" autoComplete="current-password" required /><button type="button" className="show-password" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}>{show ? <EyeOff /> : <Eye />}</button></span></label>
    {group === "staff" && staffRole !== "admin" && <p className="access-hint">Use the login details your general admin gave you.</p>}
    <div className="auth-options"><label className="remember"><input type="checkbox" /> Remember me</label><a href="/platform/forgot-password">Forgot password?</a></div>
    <button className="auth-submit" type="submit" disabled={busy}>{busy ? "Signing in…" : <>Sign in to A-set <span>→</span></>}</button>
    <p className="auth-status" aria-live="polite">{error}</p>
  </form>;
}
