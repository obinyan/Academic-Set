import type { Metadata } from "next";
import { notFound } from "next/navigation";
import DevTools from "./dev-tools";

export const metadata: Metadata = { title: "Developer tools | A-set", robots: { index: false } };

// Only available while running `pnpm dev`. The live site returns 404 here.
export default function DevPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <DevTools />;
}
