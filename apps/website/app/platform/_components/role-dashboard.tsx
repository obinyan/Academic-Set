import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { GraduationCap } from "lucide-react";
import { NotificationBell, SearchBox } from "./extra-tools";
import type { Role } from "@/lib/demo-store";
import { Greeting, RoleGate, TeachingSwitch, UserChip } from "./session";

export type NavItem = { label: string; icon: LucideIcon; href?: string; active?: boolean; tag?: string };

export function RoleDashboard({ role, roleKey, eyebrow = "A-SET WORKSPACE", title, subtitle, nav, children, greet, badge, searchPlaceholder = "Search", headerActions }: {
  role: string;
  /** Page title. Defaults to "<role> dashboard". */
  title?: string;
  roleKey: Role;
  eyebrow?: string;
  subtitle: ReactNode;
  nav: NavItem[];
  children: ReactNode;
  /** Show "Good morning, <name>" instead of "<role> dashboard". */
  greet?: boolean;
  /** Workspace label shown under the logo. */
  badge?: ReactNode;
  searchPlaceholder?: string;
  /** Buttons under the search bar (e.g. Add student). */
  headerActions?: ReactNode;
}) {
  const isTeacher = roleKey === "class-teacher" || roleKey === "subject-teacher";
  return <RoleGate role={roleKey}>
    <main className="student-app role-app">
      <aside className="student-sidebar">
        <a href={`/platform/${roleKey}`} className="student-logo"><GraduationCap /><b>A-set</b></a>
        {badge && <div className="workspace-badge">{badge}</div>}
        <nav aria-label={`${role} navigation`}>
          {nav.map(({ label, icon: Icon, href, active, tag }) => <a key={label} href={href ?? "#"} className={`${active ? "selected" : ""} ${tag ? "spaces-link" : ""}`} aria-current={active ? "page" : undefined}><Icon /><span>{label}</span>{tag && <span className="nav-new">{tag}</span>}</a>)}
        </nav>
        {isTeacher && <TeachingSwitch current={roleKey} />}
      </aside>
      <section className="student-main role-main">
        <header className="student-top">
          {greet
            ? <div className="greeting"><h1><Greeting /></h1><p>{subtitle}</p></div>
            : <div className="greeting"><span className="greeting-date">{eyebrow}</span><h1>{title ?? `${role} dashboard`}</h1><p>{subtitle}</p></div>}
          <div className="top-right">
            <div className="student-top-actions">
              <SearchBox placeholder={searchPlaceholder} pages={nav.filter((n) => n.href).map((n) => ({ label: n.label, href: n.href! }))} />
              <NotificationBell />
              <UserChip />
            </div>
            {headerActions && <div className="header-actions">{headerActions}</div>}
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

/** Empty line-chart frame (axes and gridlines) shown until real data exists. */
export function EmptyChart({ message = "Data will appear here.", min = 88, max = 100, labels = ["Mon", "Tue", "Wed", "Thu", "Fri"] }: { message?: string; min?: number; max?: number; labels?: string[] }) {
  const steps = Math.max(1, Math.round((max - min) / 2));
  const ticks = Array.from({ length: steps + 1 }, (_, i) => max - ((max - min) / steps) * i);
  return <div className="empty-chart">
    <svg viewBox="0 0 400 200" preserveAspectRatio="none" aria-hidden="true">
      {ticks.map((_, i) => <line key={i} x1="0" x2="400" y1={10 + i * (180 / steps)} y2={10 + i * (180 / steps)} />)}
    </svg>
    <div className="empty-chart-y">{ticks.map((t) => <span key={t}>{Math.round(t)}%</span>)}</div>
    <div className="empty-chart-x">{labels.map((l) => <span key={l}>{l}</span>)}</div>
    <p><span>{message}</span></p>
  </div>;
}

/** Panel header used by the admin-style pages. */
export function PanelHead({ icon: Icon, title, sub, children }: { icon: LucideIcon; title: string; sub?: string; children?: ReactNode }) {
  return <div className="panel-heading"><span className="panel-icon icon-lavender"><Icon /></span><div><h2>{title}</h2>{sub && <p>{sub}</p>}</div>{children}</div>;
}

/** Table with headers and a single empty-state row. */
export function EmptyTable({ columns, message }: { columns: string[]; message: string }) {
  return <div className="role-table-wrap"><table className="role-table">
    <thead><tr>{columns.map((c) => <th key={c}>{c}</th>)}</tr></thead>
    <tbody><tr><td colSpan={columns.length} className="empty-cell"><EmptyState>{message}</EmptyState></td></tr></tbody>
  </table></div>;
}
