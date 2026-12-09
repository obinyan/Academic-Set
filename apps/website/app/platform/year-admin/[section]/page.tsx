import { SectionPage, sectionMetadata } from "../../_components/section-page";
import { sectionSlugs } from "../../_components/workspaces";

export const dynamicParams = false;
export function generateStaticParams() { return sectionSlugs("year-admin").map((section) => ({ section })); }
export async function generateMetadata({ params }: { params: Promise<{ section: string }> }) { return sectionMetadata("year-admin", (await params).section); }

export default async function Page({ params }: { params: Promise<{ section: string }> }) {
  return <SectionPage role="year-admin" slug={(await params).section} />;
}
