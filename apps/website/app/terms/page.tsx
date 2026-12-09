import type { Metadata } from "next";
import { LegalPage } from "../legal-page";
export const metadata: Metadata = { title: "Terms of Use | A-set" };
export default function Page() {
  return <LegalPage title="Terms of Use" intro="Our full terms of use are being finalised and will be published here before A-set opens to institutions.">
    <h2>What this will cover</h2>
    <ul><li>Who can use A-set and how institutions manage accounts</li><li>Acceptable use of spaces, messages and assessments</li><li>Responsibilities of institutions, staff and students</li></ul>
  </LegalPage>;
}
