import type { Metadata } from "next";
import { Suspense } from "react";
import { GraduationCap } from "lucide-react";
import SignInForm from "./sign-in-form";
import { plugnetEnabled } from "@/lib/server/plugnet";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sign in | A-set Platform", description: "Sign in to your institution’s A-set workspace." };
function Logo(){return <a className="auth-logo" href="/" aria-label="A-set"><GraduationCap/><b>A-set</b></a>}
export default function SignInPage(){return <main className="auth-page"><section className="auth-story"><Logo/><div className="auth-story-copy"><h1>One institution.<br/><em>Connected learning.</em></h1><p>Sign in to your institution workspace to manage learning, teaching, and academic life.</p><div className="auth-illustration"><div className="auth-orb orb-one"/><div className="auth-orb orb-two"/><div className="auth-book book-back"/><div className="auth-book book-front"><BookGlyph/></div><div className="auth-laptop"><div className="laptop-screen"><GraduationCap/><i/><i/><i/></div><div className="laptop-base"/></div><span className="auth-spark spark-left">✦</span><span className="auth-spark spark-right">✦</span></div><div className="auth-story-foot"><span><i/> Learning</span><span><i/> Teaching</span><span><i/> Progress</span></div></div></section><section className="auth-panel-wrap"><div className="auth-panel"><div className="auth-tabs"><span className="auth-tab active">Sign in</span><a className="auth-tab" href="/platform/create-account">Create account <span>↗</span></a></div><Suspense fallback={null}><SignInForm plugnet={plugnetEnabled()}/></Suspense><p className="auth-account-hint">Need help signing in? Contact your institution administrator.</p></div><div className="auth-legal"><a href="/privacy">Privacy Policy</a><i/><a href="/terms">Terms of Use</a><i/><a href="/contact">Support</a></div></section></main>}
function BookGlyph(){return <div className="book-lines"><i/><i/><i/></div>}

