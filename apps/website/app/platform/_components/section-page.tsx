import { notFound } from "next/navigation";
import type { Role } from "@/lib/demo-store";
import { Info } from "lucide-react";
import { Metric, PanelHead, RoleDashboard } from "./role-dashboard";
import { navFor, WORKSPACES } from "./workspaces";

/** Renders /platform/<role>/<slug> from the section config in workspaces.tsx. */
export function SectionPage({ role, slug }: { role: Role; slug: string }) {
  const ws = WORKSPACES[role];
  const section = ws.sections[slug];
  if (!section) notFound();
  return <RoleDashboard role={ws.label} roleKey={role} eyebrow={`${ws.label.toUpperCase()} WORKSPACE`} title={section.title} subtitle={section.subtitle} nav={navFor(role, slug)} headerActions={section.headerAction}>
    {section.metrics && <div className={`role-metrics-grid ${section.metrics.length === 4 ? "four" : section.metrics.length === 2 ? "two" : section.metrics.length === 1 ? "one" : ""}`}>
      {section.metrics.map((m) => <Metric key={m.label} icon={m.icon} label={m.label} value={m.value} />)}
    </div>}
    <div className="design-grid two-wide section-grid">
      {section.blocks.map((b) => <article key={b.title} id={b.id} className={`student-panel role-panel ${b.wide ? "admin-wide" : ""}`}>
        <PanelHead icon={b.icon} title={b.title} sub={b.sub}>{b.action}</PanelHead>
        {b.body}
      </article>)}
    </div>
    {section.note && <div className="policy-bar"><Info /><p>{section.note}</p></div>}
  </RoleDashboard>;
}

export function sectionMetadata(role: Role, slug: string) {
  const s = WORKSPACES[role].sections[slug];
  return { title: `${s ? s.title : "Not found"} · ${WORKSPACES[role].label} | A-set` };
}
