import type { Metadata } from "next";
import { LegalPage } from "../legal-page";
export const metadata: Metadata = { title: "Accessibility | A-set" };
export default function Page() {
  return <LegalPage title="Accessibility" intro="We want everyone in a learning community to be able to use A-set. Our full accessibility statement will be published here.">
    <h2>What this will cover</h2>
    <ul><li>The accessibility standards A-set aims to meet</li><li>Known limitations and what we’re doing about them</li><li>How to report an accessibility problem</li></ul>
  </LegalPage>;
}
