import type { Metadata } from "next";
import ContactForm from "./contact-form";
import { ArrowRight, CalendarDays, Check, ChevronDown, Clock3, GraduationCap, Handshake, Headphones, Mail, MessageCircle, ShieldCheck, UserRound } from "lucide-react";

export const metadata: Metadata = {
  title: "Contact & Help | A-set",
  description: "Get in touch with A-set about a demo, platform support, or a question about your institution.",
};
function Brand({light=false}:{light?:boolean}) { return <a className={`brand${light?" brand-light":""}`} href="/" aria-label="A-set home"><span className="brand-cap"><GraduationCap size={27} strokeWidth={2.6}/></span><span>A-set</span></a>; }
function Photo({scene,className=""}:{scene:string;className?:string}) { return <div className={`photo photo-${scene} ${className}`} role="img" aria-label="People working together in an education community"/>; }
const routes = [
 {icon:CalendarDays,title:"Request a demo",text:"See A-set in action and explore how it can work for your institution.",action:"Request a demo",href:"#demo",tone:"lavender"},
 {icon:Headphones,title:"Platform support",text:"Get help with using A-set, account access, or a technical issue.",action:"Get support",href:"#message",tone:"mint"},
 {icon:Handshake,title:"General enquiries",text:"Ask us about partnerships, integrations, or working with A-set.",action:"Contact our team",href:"#message",tone:"peach"},
];
const faqs = [
 {q:"Who can use A-set?",a:"A-set is designed for educational institutions and teaching organizations, including schools, universities, polytechnics, and other learning communities."},
 {q:"How can our institution request a demo?",a:"Use the request form on this page and select “Request a demo.” Our team can then learn about your institution and arrange a walkthrough."},
 {q:"Can A-set be tailored to our institution?",a:"Yes. Institutions can start with a standard setup or discuss tailoring roles, academic structures, and workflows to match their needs."},
 {q:"How do learners and staff get access?",a:"Institution administrators organize users and assign roles. The exact sign-in details and access process can be configured for each institution."},
 {q:"Where can current users get help?",a:"Current users can sign in to reach account-specific support. You can also use the form here and select “Platform support.”"},
];
export default function ContactPage() {
 const platformUrl = "/platform";
 const signInUrl = "/platform/sign-in";
 return <main className="contact-page" id="top">
<header className="site-header"><Brand/><nav aria-label="Main navigation"><a href="/platform/create-account">Platform</a><a href="/how-it-works">How it works</a><a className="nav-current" href="/contact">Contact & Help</a></nav><div className="header-actions"><a className="sign-in" href={signInUrl}>Sign in</a><a className="button button-lime button-small" href="#demo">Request a demo <ArrowRight size={15}/></a></div></header>
  <section className="contact-hero"><div className="contact-hero-copy"><span className="eyebrow"><i className="eyebrow-dot"/> HERE WHEN YOU NEED US</span><h1>How can we help your <span>institution?</span></h1><p>Get help getting started with A-set, ask a question, or find the right support for your learning community.</p><div className="hero-actions"><a className="button button-lime" href="#demo">Talk to our team <ArrowRight size={16}/></a><a className="button button-outline" href="#faq">Browse FAQs <ChevronDown size={16}/></a></div><div className="contact-hero-note"><span><ShieldCheck/></span><span>Support for schools, universities, polytechnics, and teaching organizations.</span></div></div><div className="contact-hero-visual"><Photo scene="hero"/><div className="support-float"><span><MessageCircle/></span><div><b>We’re here to help</b><small>One team for your A-set questions</small></div><i/></div><span className="contact-spark">✳</span></div></section>
  <section className="contact-routes section" id="demo"><div className="section-heading centered"><span className="kicker">HOW CAN WE HELP?</span><h2>Talk to the right team<span className="underline"/></h2><p>Choose what you need and we’ll help you take the next step.</p></div><div className="contact-route-grid">{routes.map((route)=>{const Icon=route.icon;return <article className="contact-route-card" key={route.title}><span className={`route-icon ${route.tone}`}><Icon/></span><span className="route-small">A-SET SUPPORT</span><h3>{route.title}</h3><p>{route.text}</p><a href={route.href}>{route.action}<ArrowRight/></a></article>;})}</div></section>
  <section className="contact-form-section section" id="message"><div className="contact-form-card"><span className="kicker">SEND US A MESSAGE</span><h2>Tell us what you need.</h2><p className="form-intro">Share a few details and our team can follow up with you.</p><ContactForm/></div><aside className="contact-info-card"><span className="kicker">HELPFUL INFORMATION</span><h3>We’ll point you<br/>in the right direction.</h3><div className="contact-info-list"><div><span><Mail/></span><p><b>Email</b><small>Use the form to reach our team</small></p></div><div><span><Clock3/></span><p><b>Response time</b><small>We aim to reply within one business day.</small></p></div><div><span><CalendarDays/></span><p><b>Availability</b><small>Monday–Friday, during business hours.</small></p></div></div><div className="existing-user"><span><UserRound/></span><div><b>Already using A-set?</b><p>Sign in for account-specific help and updates.</p><a href={signInUrl}>Sign in to A-set <ArrowRight/></a></div></div></aside></section>
  <section className="contact-faq section" id="faq"><div className="faq-heading"><div><span className="kicker">QUICK ANSWERS</span><h2>Good to know.</h2><p>Find answers to common questions about A-set and getting support.</p></div><a href="#message">Still need help? <ArrowRight/></a></div><div className="faq-list">{faqs.map((item,i)=><details className="faq-item" key={item.q} open={i===0}><summary><span><i>0{i+1}</i>{item.q}</span><ChevronDown/></summary><p>{item.a}</p></details>)}</div></section>
  <section className="contact-cta section"><div className="contact-cta-copy"><span className="kicker kicker-light">LET’S TALK ABOUT YOUR INSTITUTION</span><h2>Let’s make learning<br/>work better <em>together.</em></h2><p>Explore A-set with our team and see how one connected platform can support your people and learning.</p><div><a className="button button-lime" href="#demo">Request a demo <ArrowRight size={16}/></a><a className="cta-text-link" href="#message">Send us a message <ArrowRight size={16}/></a></div></div><div className="contact-cta-art"><Photo scene="teacher"/><div><span><Check/></span><b>A clearer way to work together</b></div></div></section>
  <footer className="site-footer"><div className="footer-top"><div className="footer-brand"><Brand light/><p>One platform for every<br/>learning community.</p><small>© 2026 A-set. All rights reserved.</small></div><div className="footer-col"><b>Platform</b><a href="/#platform">Features</a><a href="/#platform">For educators</a><a href="/#platform">For academic leaders</a><a href="/#platform">Assessments & CBT</a></div><div className="footer-col"><b>How it works</b><a href="/how-it-works">Overview</a><a href="/how-it-works#stage-1">Set up</a><a href="/how-it-works#stage-2">Roles & teams</a><a href="/how-it-works#stage-5">Measure impact</a></div><div className="footer-col"><b>Contact & Help</b><a href="#message">Contact us</a><a href="#faq">Help center</a><a href="#faq">FAQs</a><a href="#message">Community</a></div><div className="footer-actions"><a className="button button-footer" href={signInUrl}>Sign in</a><a className="button button-lime" href="#demo">Request a demo <ArrowRight size={15}/></a></div></div><div className="footer-bottom"><span>Academic Set — a connected space for education.</span><span><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/accessibility">Accessibility</a><a href="#message">Contact</a></span><a className="back-top" href="#top">Back to top ↑</a></div></footer>
 </main>;
}






