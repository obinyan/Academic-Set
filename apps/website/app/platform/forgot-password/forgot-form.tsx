"use client";
import { useState } from "react";
import { ArrowLeft, GraduationCap, ShieldCheck, UsersRound } from "lucide-react";

type Who = "student" | "teacher" | "staff" | "admin";
const OPTIONS: { key: Who; title: string; copy: string; icon: typeof GraduationCap }[] = [
  { key: "student", title: "Student", copy: "Learners and course participants", icon: GraduationCap },
  { key: "teacher", title: "Teacher", copy: "Class and subject teachers", icon: UsersRound },
  { key: "staff", title: "Staff & Admin", copy: "Admin, year admin and exam board", icon: ShieldCheck },
];

export default function ForgotPasswordForm() {
  const [who, setWho] = useState<Who | null>(null);
  if (!who) return <div className="access-step">
    <p className="access-question">Who are you?</p>
    <div className="access-picker">{OPTIONS.map(({ key, title, copy, icon: Icon }) => <button type="button" key={key} className="access-card" onClick={() => setWho(key)}><span className="access-card-icon"><Icon /></span><b>{title}</b><small>{copy}</small></button>)}</div>
  </div>;
  return <div className="access-step">
    <div className="access-selected"><button type="button" className="access-back" onClick={() => setWho(null)}><ArrowLeft /> Change</button></div>
    {who === "staff"
      ? <>
          <p className="access-question">Year admin or exam board member?</p>
          <p className="muted-text">Ask your general admin to reset your password. They can do it from <b>Staff</b> in their workspace and give you a new temporary password.</p>
          <p className="access-question">General admin?</p>
          <p className="muted-text">Password reset by email is coming soon. Until then, contact A-set support and we’ll help you back in.</p>
          <a className="auth-submit" href="/contact">Contact A-set support <span>→</span></a>
        </>
      : <>
          <p className="muted-text">Ask your institution’s general admin to reset your password. They can do it from <b>{who === "student" ? "Students" : "Staff"}</b> in their workspace and give you a new temporary password. You can change it afterwards from <b>Profile & password</b>.</p>
          <a className="auth-submit" href="/platform/sign-in">Back to sign in <span>→</span></a>
        </>}
  </div>;
}
