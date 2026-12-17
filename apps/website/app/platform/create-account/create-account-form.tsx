"use client";
import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Building2, Eye, EyeOff, GraduationCap, KeyRound, Landmark, LockKeyhole, Mail, ShieldCheck, UserRound, UsersRound, HeartHandshake } from "lucide-react";
import { ROLE_HOME, signUpAdmin, signUpGuardian, signUpWithCode , serverAction } from "@/lib/store";

type Kind = "admin" | "teacher" | "student" | "guardian";
type TeacherKind = "class-teacher" | "subject-teacher";

const KINDS: { key: Kind; title: string; copy: string; icon: typeof GraduationCap }[] = [
  { key: "admin", title: "Admin", copy: "Set up and manage your institution", icon: ShieldCheck },
  { key: "teacher", title: "Teacher", copy: "Join with a teacher access code", icon: UsersRound },
  { key: "student", title: "Student", copy: "Join with a student access code", icon: GraduationCap },
  { key: "guardian", title: "Parent/guardian", copy: "Join with the invite code from the school", icon: HeartHandshake },
];

const isKind = (v: string | null): v is Kind => v === "admin" || v === "teacher" || v === "student" || v === "guardian";

export default function CreateAccountForm() {
  const router = useRouter();
  const params = useSearchParams();
  const initial = params.get("as");
  const [kind, setKind] = useState<Kind | null>(isKind(initial) ? initial : null);
  const [teacherKind, setTeacherKind] = useState<TeacherKind | null>(null);
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");

  const back = () => { setError(""); if (kind === "teacher" && teacherKind) setTeacherKind(null); else setKind(null); };

  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !event.currentTarget.reportValidity()) return;
    const data = new FormData(event.currentTarget);
    const get = (k: string) => String(data.get(k) ?? "");
    if (get("password") !== get("confirm")) return setError("The two passwords don't match.");

    setBusy(true);
    type R = ReturnType<typeof signUpAdmin>;
    const result = kind === "guardian"
      ? await serverAction<R>("signUpGuardian", { institutionCode: get("institution"), inviteCode: get("accessCode"), name: get("name"), email: get("email"), password: get("password") })
      : kind === "admin"
      ? await serverAction<R>("signUpAdmin", { institutionName: get("institutionName"), name: get("name"), email: get("email"), password: get("password"), licenceKey: get("licenceKey") })
      : await serverAction<R>("signUpWithCode", { kind: kind === "student" ? "student" : teacherKind!, institutionCode: get("institution"), accessCode: get("accessCode"), name: get("name"), email: get("email"), password: get("password") });
    setBusy(false);
    if (!result.ok) return setError(result.error);
    router.push(ROLE_HOME[result.value.roles[0]]);
  }

  // Step 1: what are you signing up as?
  if (!kind) {
    return <div className="access-step">
      <p className="access-question">What are you signing up as?</p>
      <div className="access-picker four">
        {KINDS.map(({ key, title, copy, icon: Icon }) => <button type="button" key={key} className="access-card" onClick={() => { setKind(key); setError(""); }}>
          <span className="access-card-icon"><Icon /></span><b>{title}</b><small>{copy}</small>
        </button>)}
      </div>
    </div>;
  }

  // Step 1b: teachers choose class or subject teacher
  if (kind === "teacher" && !teacherKind) {
    return <div className="access-step">
      <div className="access-selected"><button type="button" className="access-back" onClick={back}><ArrowLeft /> Change</button><span><UsersRound /> Signing up as <b>Teacher</b></span></div>
      <p className="access-question">What kind of teacher are you?</p>
      <div className="access-picker two">
        <button type="button" className="access-card" onClick={() => setTeacherKind("class-teacher")}><span className="access-card-icon"><UsersRound /></span><b>Class teacher</b><small>You manage a class: attendance, roster, class space</small></button>
        <button type="button" className="access-card" onClick={() => setTeacherKind("subject-teacher")}><span className="access-card-icon"><Landmark /></span><b>Subject teacher</b><small>You teach subjects across one or more classes</small></button>
      </div>
      <p className="access-hint">Teach both? Pick one now. You can add the other from inside your workspace.</p>
    </div>;
  }

  const label = kind === "admin" ? "Admin" : kind === "student" ? "Student" : kind === "guardian" ? "Parent/guardian" : teacherKind === "class-teacher" ? "Class teacher" : "Subject teacher";
  const Icon = KINDS.find((k) => k.key === kind)!.icon;

  return <form className="auth-form create-form" onSubmit={submit}>
    <div className="access-selected"><button type="button" className="access-back" onClick={back}><ArrowLeft /> Change</button><span><Icon /> Signing up as <b>{label}</b></span></div>

    {kind === "admin"
      ? <label>Institution name<span className="auth-input"><Building2 /><input name="institutionName" placeholder="e.g. Bright Minds Lecture House" required /></span></label>
      : <div className="access-row">
          <label>Institution code<span className="auth-input"><Building2 /><input name="institution" placeholder="e.g. AS-7K2QD" required /></span></label>
          <label>{kind === "guardian" ? "Invite code" : kind === "student" ? "Student access code" : "Teacher access code"}<span className="auth-input"><KeyRound /><input name="accessCode" placeholder={kind === "guardian" ? "GDN-…" : kind === "student" ? "STU-…" : "TCH-…"} required /></span></label>
        </div>}

    <label>Full name<span className="auth-input"><UserRound /><input name="name" placeholder="Your full name" autoComplete="name" required /></span></label>
    <label>Email<span className="auth-input"><Mail /><input name="email" type="email" placeholder="you@example.com" autoComplete="email" required /></span></label>
    <div className="access-row">
      <label>Password<span className="auth-input"><LockKeyhole /><input name="password" type={show ? "text" : "password"} placeholder="At least 8 characters" minLength={8} autoComplete="new-password" required /><button type="button" className="show-password" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}>{show ? <EyeOff /> : <Eye />}</button></span></label>
      <label>Confirm password<span className="auth-input"><KeyRound /><input name="confirm" type={show ? "text" : "password"} placeholder="Enter it again" minLength={8} autoComplete="new-password" required /></span></label>
    </div>
    {kind === "admin" && <label>Licence key (optional)<span className="auth-input"><KeyRound /><input name="licenceKey" placeholder="Larger institutions: ASET-XXXX-XXXX-XXXX" /></span></label>}
    {kind === "admin" && <p className="access-hint">No key? You’ll start on the Standard plan and can add a key later in Settings.</p>}
    {kind === "guardian" ? <p className="access-hint">Use the email address the school invited. Already have a guardian account? Sign in and add the child from Profile instead.</p>
      : kind !== "admin" && <p className="access-hint">Your institution admin shares the institution code and access code.</p>}
    <label className="remember terms-check"><input type="checkbox" required /> I agree to the Terms of Use and Privacy Policy.</label>
    <button className="auth-submit" type="submit">{kind === "admin" ? "Create institution" : "Create account"} <span>→</span></button>
    <p className="auth-status" aria-live="polite">{error}</p>
  </form>;
}
