import type { Metadata } from "next";
import { CalendarDays, Megaphone, MessageSquare, ShieldCheck } from "lucide-react";
import { PanelHead, RoleDashboard } from "../_components/role-dashboard";
import { navFor } from "../_components/workspaces";
import { ChildSwitcher, GuardianOverview, GuardianUpcoming, LatestNotices } from "../_components/guardian-tools";

export const metadata: Metadata = { title: "Parent/guardian | A-set", description: "Follow your child’s results, attendance and fees." };

export default function GuardianPage() {
  return <RoleDashboard
    role="Parent/guardian" roleKey="guardian" greet
    subtitle="Your child’s progress, as shared by the school."
    badge="Parent/guardian"
    searchPlaceholder="Search pages and notices…"
    headerActions={<ChildSwitcher />}
    nav={navFor("guardian")}>

    <GuardianOverview />

    <div className="design-grid three">
      <article className="student-panel role-panel">
        <PanelHead icon={Megaphone} title="Notice board" sub="Latest from the school"><a href="/platform/guardian/notices" className="panel-action">View all</a></PanelHead>
        <LatestNotices href="/platform/guardian/notices" />
      </article>
      <article className="student-panel role-panel">
        <PanelHead icon={CalendarDays} title="Coming up" sub="School events for your child’s year" />
        <GuardianUpcoming />
      </article>
      <article className="student-panel role-panel">
        <PanelHead icon={MessageSquare} title="Talk to the school" sub="Message the admin or your child’s teachers" />
        <a href="/platform/guardian/messages" className="role-primary-action wide"><MessageSquare /> Open messages</a>
        <p className="role-guidance"><ShieldCheck /> The school decides what you can see. Access is read-only and private to you.</p>
      </article>
    </div>
  </RoleDashboard>;
}
