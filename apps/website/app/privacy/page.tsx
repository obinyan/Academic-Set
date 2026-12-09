import type { Metadata } from "next";
import { LegalPage } from "../legal-page";
export const metadata: Metadata = { title: "Privacy Policy | A-set" };
export default function Page() {
  return <LegalPage title="Privacy Policy" intro="Our full privacy policy is being finalised and will be published here before A-set opens to institutions.">
    <h2>What this will cover</h2>
    <ul><li>What information A-set collects about institutions, staff and students</li><li>How that information is used and who can see it inside an institution</li><li>How long information is kept and how to ask for it to be deleted</li></ul>
  </LegalPage>;
}
