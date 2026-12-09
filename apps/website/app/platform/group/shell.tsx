"use client";
import { RoleDashboard } from "../_components/role-dashboard";
import { useSession } from "../_components/session";
import { navFor, WORKSPACES } from "../_components/workspaces";
import { GroupScreen } from "../_components/group-tools";
import type { Role } from "@/lib/demo-store";

const SLUG: Partial<Record<Role, string>> = { student: "groups", "class-teacher": "groups", "subject-teacher": "groups", admin: "students" };

/** Shows a group inside the signed-in person's own workspace. */
export default function GroupShell() {
  const { ready, role } = useSession();
  if (!ready) return null;
  if (!role) return <main className="dev-page"><GroupScreen /></main>;
  return <RoleDashboard role={WORKSPACES[role].label} roleKey={role} eyebrow={`${WORKSPACES[role].label.toUpperCase()} WORKSPACE`} title="Group" subtitle="Group study and group projects" nav={navFor(role, SLUG[role])}>
    <GroupScreen />
  </RoleDashboard>;
}
