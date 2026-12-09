"use client";
import { RoleDashboard } from "../_components/role-dashboard";
import { useSession } from "../_components/session";
import { navFor, WORKSPACES } from "../_components/workspaces";
import { ASSESSMENTS_SLUG, AssessmentScreen } from "../_components/test-tools";

/** Wraps the assessment screen in the signed-in person's own workspace (sidebar, header). */
export default function AssessmentShell() {
  const { ready, role } = useSession();
  if (!ready) return null;
  if (!role) return <main className="dev-page"><AssessmentScreen /></main>;
  return <RoleDashboard role={WORKSPACES[role].label} roleKey={role} eyebrow={`${WORKSPACES[role].label.toUpperCase()} WORKSPACE`} title="Assessment" subtitle="Questions, test, marking and results" nav={navFor(role, ASSESSMENTS_SLUG[role])}>
    <AssessmentScreen />
  </RoleDashboard>;
}
