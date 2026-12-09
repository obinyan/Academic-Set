import { SectionPage, sectionMetadata } from "../../_components/section-page";
import { sectionSlugs } from "../../_components/workspaces";

export const dynamicParams = false;
export function generateStaticParams() { return sectionSlugs("guardian").map((section) => ({ section })); }
export async function generateMetadata({ params }: { params: Promise<{ section: string }> }) { return sectionMetadata("guardian", (await params).section); }

export default async function Page({ params }: { params: Promise<{ section: string }> }) {
  return <SectionPage role="guardian" slug={(await params).section} />;
}
