import type { Metadata } from "next";
import { GraduationCap } from "lucide-react";
import ForgotPasswordForm from "./forgot-form";

export const metadata: Metadata = { title: "Forgot password | A-set Platform", description: "Get back into your A-set account." };

export default function ForgotPasswordPage() {
  return <main className="auth-page"><section className="auth-story"><a className="auth-logo" href="/" aria-label="A-set"><GraduationCap /><b>A-set</b></a><div className="auth-story-copy"><h1>Locked out?<br /><em>We’ll get you back in.</em></h1><p>Your institution manages accounts, so the fastest way back in is usually your admin.</p></div></section>
    <section className="auth-panel-wrap"><div className="auth-panel"><div className="auth-tabs"><a className="auth-tab" href="/platform/sign-in">Sign in</a><span className="auth-tab active">Reset password</span></div><ForgotPasswordForm /></div>
      <div className="auth-legal"><a href="/privacy">Privacy Policy</a><i /><a href="/terms">Terms of Use</a><i /><a href="/contact">Support</a></div></section></main>;
}
