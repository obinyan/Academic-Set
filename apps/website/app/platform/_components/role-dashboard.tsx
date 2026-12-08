import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Bell, ChevronRight, GraduationCap, Search, UserRound } from "lucide-react";

type NavItem = { label: string; icon: LucideIcon; href?: string; active?: boolean };

export function RoleDashboard({ role, subtitle, nav, switchLabel, switchHref, children }: {
  role: string;
  subtitle: string;
  nav: NavItem[];
  switchLabel: string;
  switchHref: string;
  children: ReactNode;
}) {
  return <main className="student-app role-app">
    <aside className="student-sidebar">
      <a href="/platform" className="student-logo"><GraduationCap /><b>A-set</b></a>
      <nav aria-label={`${role} navigation`}>
        {nav.map(({ label, icon: Icon, href, active }) => <a key={label} href={href ?? "#"} className={active ? "selected" : ""}><Icon /><span>{label}</span></a>)}
      </nav>
      <div className="role-workspace-switch"><span>Switch workspace</span><a href={switchHref}><ChevronRight /><span>{switchLabel}</span></a></div>
    </aside>
    <section className="student-main role-main">
      <header className="student-top"><div className="greeting"><span className="greeting-date">A-SET WORKSPACE</span><h1>{role} dashboard</h1><p>{subtitle}</p></div><div className="student-top-actions"><label className="student-search"><Search /><input aria-label="Search" placeholder="Search" /></label><button className="bell-button" aria-label="Notifications"><Bell /></button><span className="user-chip role-user"><span className="user-avatar"><UserRound /></span><ChevronRight /></span></div></header>
      {children}
    </section>
  </main>;
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="platform-empty"><span>{children}</span></div>;
}
