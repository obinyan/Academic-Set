import type { Metadata } from "next";
import { BarChart3, BookOpen, ClipboardCheck, House, KeyRound, Layers3, Settings2, ShieldCheck, UsersRound } from "lucide-react";
import { RoleDashboard } from "../_components/role-dashboard";
import AdminConsole from "./admin-console";

export const metadata: Metadata = { title: "Admin workspace | A-set", description: "General admin dashboard." };

const nav = [
  { label: "Overview", icon: House, active: true, href: "/platform/admin" },
  { label: "Access codes", icon: KeyRound, href: "#access-codes" },
  { label: "Staff accounts", icon: ShieldCheck, href: "#staff" },
  { label: "People", icon: UsersRound, href: "#people" },
  { label: "Years & classes", icon: Layers3 },
  { label: "Subjects", icon: BookOpen },
  { label: "Exams", icon: ClipboardCheck },
  { label: "Reports", icon: BarChart3 },
  { label: "Settings", icon: Settings2 },
];

export default function AdminPage() {
  return <RoleDashboard role="General admin" roleKey="admin" eyebrow="ADMIN WORKSPACE" subtitle="Manage your institution, people and access" nav={nav}>
    <AdminConsole />
  </RoleDashboard>;
}
