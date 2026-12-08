import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Bell, GraduationCap, Search } from "lucide-react";
import type { Role } from "@/lib/demo-store";
import { RoleGate, TeachingSwitch, UserChip } from "./session";

export type NavItem = { label: string; icon: LucideIcon; href?: string; active?: boolean };

export function RoleDashboard({ role, roleKey, eyebrow = "A-SET WORKSPACE", subtitle, nav, children }: {
  role: string;
  roleKey: Role;
  eyebrow?: string;
  subtitle: string;
  nav: NavItem[];
  children: ReactNode;
}) {
  const isTeacher = roleKey === "class-teacher" || roleKey === "subject-teacher";
  return <RoleGate role={roleKey}>
    <main className="student-app role-app">
      <aside className="student-sidebar">
        <a href={`/platform/${roleKey}`} className="student-logo"><GraduationCap /><b>A-set</b></a>
        <nav aria-label={`${role} navigation`}>
          {nav.map(({ label, icon: Icon, href, active }) => <a key={label} href={href ?? "#"} className={active ? "selected" : ""}><Icon /><span>{label}</span></a>)}
        </nav>
        {isTeacher && <TeachingSwitch current={roleKey} />}
      </aside>
      <section className="student-main role-main">
        <header className="student-top">
          <div className="greeting"><span className="greeting-date">{eyebrow}</span><h1>{role} dashboard</h1><p>{subtitle}</p></div>
          <div className="student-top-actions">
            <label className="student-search"><Search /><input aria-label="Search" placeholder="Search" /></label>
            <button className="bell-button" aria-label="Notifications"><Bell /></button>
            <UserChip />
          </div>
        </header>
        {isTeacher && <div className="mobile-switch"><TeachingSwitch current={roleKey} /></div>}
        {children}
      </section>
    </main>
  </RoleGate>;
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="platform-empty"><span>{children}</span></div>;
}

export function Metric({ icon: Icon, label, value = "—" }: { icon: LucideIcon; label: string; value?: ReactNode }) {
  return <article className="student-panel role-metric"><span className="panel-icon icon-lavender"><Icon /></span><div><p>{label}</p><strong>{value}</strong></div></article>;
}
