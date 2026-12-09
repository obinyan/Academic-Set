import { ArrowRight, GraduationCap } from "lucide-react";
import type { ReactNode } from "react";

function Brand({ light = false }: { light?: boolean }) {
  return <a className={`brand${light ? " brand-light" : ""}`} href="/" aria-label="A-set home"><span className="brand-cap"><GraduationCap size={27} strokeWidth={2.6} /></span><span>A-set</span></a>;
}

/** Simple page shell for Privacy, Terms and Accessibility. The final legal text is still to be written. */
export function LegalPage({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return <main id="top">
    <header className="site-header"><Brand /><nav aria-label="Main navigation"><a href="/platform/create-account">Platform</a><a href="/how-it-works">How it works</a><a href="/contact">Contact & Help</a></nav><div className="header-actions"><a className="sign-in" href="/platform/sign-in">Sign in</a><a className="button button-lime button-small" href="/contact#demo">Request a demo <ArrowRight size={15} /></a></div></header>
    <section className="legal-page">
      <span className="auth-eyebrow">A-SET</span>
      <h1>{title}</h1>
      <p className="legal-intro">{intro}</p>
      <div className="legal-body">{children}</div>
      <p className="legal-contact">Questions? <a href="/contact">Contact us</a>.</p>
    </section>
    <footer className="site-footer"><div className="footer-bottom"><span>Academic Set — a connected space for education.</span><span><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/accessibility">Accessibility</a><a href="/contact">Contact</a></span><a className="back-top" href="#top">Back to top ↑</a></div></footer>
  </main>;
}
