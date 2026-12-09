import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DEV_TOOLS } from "@/lib/dev-flag";
import DevTools from "./dev-tools";
import { WORKSPACES } from "../platform/_components/workspaces";
import type { Role } from "@/lib/demo-store";

export const metadata: Metadata = { title: "Developer tools | A-set", robots: { index: false } };

// Only available while running `pnpm dev`. The live site returns 404 here.
export default function DevPage() {
  if (!DEV_TOOLS) notFound();
  const sections = (Object.keys(WORKSPACES) as Role[]).map((role) => ({
    group: WORKSPACES[role].label,
    items: [{ label: "Overview", href: `/platform/${role}` }, ...Object.entries(WORKSPACES[role].sections).map(([slug, sec]) => ({ label: sec.title, href: `/platform/${role}/${slug}` }))],
  }));
  return <DevTools sections={sections} />;
}
