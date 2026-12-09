import type { Metadata } from "next";
import { Suspense } from "react";
import GroupShell from "./shell";

export const metadata: Metadata = { title: "Group | A-set" };

/** One page for every group study / group project: /platform/group?id=<id> */
export default function GroupPage() {
  return <Suspense fallback={null}><GroupShell /></Suspense>;
}
