"use client";
import { useState } from "react";
import { Compass, X } from "lucide-react";

export const PLATFORM_PAGES = [
  { group: "Access", items: [
    { label: "Sign in", href: "/platform/sign-in" },
    { label: "Create account", href: "/platform/create-account" },
    { label: "Forgot password", href: "/platform/forgot-password" },
  ] },
  { group: "Workspaces", items: [
    { label: "General admin", href: "/platform/admin" },
    { label: "Year admin", href: "/platform/year-admin" },
    { label: "Exam board", href: "/platform/exam-board" },
    { label: "Class teacher", href: "/platform/class-teacher" },
    { label: "Subject teacher", href: "/platform/subject-teacher" },
    { label: "Student", href: "/platform/student" },
  ] },
  { group: "Website", items: [
    { label: "Homepage", href: "/" },
    { label: "How it works", href: "/how-it-works" },
    { label: "Contact & Help", href: "/contact" },
    { label: "Privacy / Terms / Accessibility", href: "/privacy" },
  ] },
];

/** Floating "jump to page" button. Rendered only in development (see platform/layout.tsx). */
export function DevNavigator() {
  const [open, setOpen] = useState(false);
  return <div className="dev-nav">
    {open && <div className="dev-nav-pop" role="dialog" aria-label="Developer navigator">
      <div className="dev-nav-head"><b>Jump to page</b><a href="/dev">Dev tools →</a></div>
      {PLATFORM_PAGES.map((g) => <div key={g.group}><small>{g.group}</small>{g.items.map((p) => <a key={p.href} href={p.href}>{p.label}</a>)}</div>)}
    </div>}
    <button type="button" className="dev-nav-fab" onClick={() => setOpen(!open)} aria-label="Developer navigator">{open ? <X /> : <Compass />}<span>DEV</span></button>
  </div>;
}
