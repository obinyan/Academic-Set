import type { Metadata } from "next";
import { Suspense } from "react";
import AssessmentShell from "./shell";

export const metadata: Metadata = { title: "Assessment | A-set" };

/** One page for every test: /platform/assessment?id=<id>&mode=questions|marking|take|result */
export default function AssessmentPage() {
  return <Suspense fallback={null}><AssessmentShell /></Suspense>;
}
