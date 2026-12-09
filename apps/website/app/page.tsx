import {
  ArrowDownRight, ArrowRight, BarChart3, BookOpen, Building2, Check,
  ClipboardCheck, GraduationCap, Landmark, Layers3, Monitor, Settings2,
  UsersRound, Workflow,
} from "lucide-react";

const features = [
  { icon: BookOpen, tone: "rose", title: "Learning & resources", copy: "Give learners a focused, engaging space to access courses, learning materials, and institutional resources anytime, anywhere.", scene: "learner" },
  { icon: GraduationCap, tone: "mint", title: "Teaching & academic management", copy: "Plan, deliver, and manage teaching, courses, classes, programmes, and academic records with ease.", scene: "teacher" },
  { icon: Monitor, tone: "lilac", title: "Assessments & CBT", copy: "Create, schedule, and deliver secure assessments, including computer-based tests, with reliable results and streamlined grading.", scene: "cbt" },
  { icon: BarChart3, tone: "blue", title: "People, operations & reporting", copy: "Manage users, roles, academic structures, and key operations, and turn activity into clear, actionable reports.", scene: "operations" },
];

const experiences = [
  { icon: UsersRound, title: "Student Workspace", copy: "A personalized space to learn, access resources, submit work, take assessments, and track progress.", scene: "learner", tint: "peach" },
  { icon: Workflow, title: "Teacher Collaboration (Class Space)", copy: "A dedicated space to plan lessons, share materials, engage learners, and manage class activity together.", scene: "teacher", tint: "green" },
  { icon: Monitor, title: "Assessments & CBT", copy: "Create and deliver quizzes, tests, and computer-based exams with secure, reliable, and efficient grading.", scene: "cbt", tint: "sky" },
];

const roles = [
  { icon: GraduationCap, title: "Learners", copy: "Access courses and resources, complete assignments, and track your learning progress in one place.", scene: "learner" },
  { icon: UsersRound, title: "Educators", copy: "Create and deliver learning experiences, manage classes, assess learners, and collaborate with your teaching team.", scene: "teacher" },
  { icon: Landmark, title: "Academic Leaders", copy: "Oversee programmes, monitor academic performance, and ensure quality and compliance across the institution.", scene: "operations" },
  { icon: Settings2, title: "Operations Teams", copy: "Manage users, roles, schedules, assessments, and institutional operations with clear reporting.", scene: "operations" },
];

const steps = [
  { title: "Configure your institution", copy: "Set up your institution’s details, programmes, and academic structure.", icon: Building2, tint: "sand" },
  { title: "Assign roles and structures", copy: "Add users and assign roles, then organize classes, courses, and teams.", icon: UsersRound, tint: "mint" },
  { title: "Run learning and assessments", copy: "Deliver courses, share resources, manage classes, and conduct quizzes, tests, and CBT exams.", icon: ClipboardCheck, tint: "lilac" },
  { title: "Review progress and records", copy: "Track learning activity, assessment results, and academic records with actionable reports.", icon: BarChart3, tint: "blue" },
];

function Brand({ light = false }: { light?: boolean }) {
  return <a className={`brand${light ? " brand-light" : ""}`} href="#top" aria-label="A-set home"><span className="brand-cap"><GraduationCap size={27} strokeWidth={2.6} /></span><span>A-set</span></a>;
}
function Photo({ scene, className = "" }: { scene: string; className?: string }) {
  return <div className={`photo photo-${scene} ${className}`} role="img" aria-label={`${scene} at an educational institution`} />;
}

export default function Home() {
  const platformUrl = "/platform";
  const signInUrl = "/platform/sign-in";
  return <main id="top">
    <header className="site-header">
      <Brand />
      <nav aria-label="Main navigation"><a href="/platform/create-account">Platform</a><a href="/how-it-works">How it works</a><a href="/contact">Contact & Help</a></nav>
      <div className="header-actions"><a className="sign-in" href={signInUrl}>Sign in</a><a className="button button-lime button-small" href="/contact#demo">Request a demo <ArrowRight size={15} /></a></div>
    </header>

    <section className="hero">
      <div className="hero-copy">
        <div className="eyebrow"><span className="eyebrow-dot" /> A connected platform for education</div>
        <h1>One platform<br />for every <span>learning</span><br />community.</h1>
        <p>Connect learners, teaching teams, academic leaders, and institution operations on a single, easy-to-use education platform.</p>
        <div className="hero-actions"><a className="button button-lime" href="#platform">Explore A-set <ArrowRight size={17} /></a><a className="button button-outline" href="/contact#demo">Request a demo</a></div>
        <div className="hero-note"><span className="mini-avatars"><i>✦</i><i>●</i><i>◒</i></span><span>For every kind of learning community</span></div>
      </div>
      <div className="hero-visual"><Photo scene="hero" /><div className="exam-float"><div className="exam-head"><span className="exam-icon"><ClipboardCheck size={16} /></span><span><b>CBT practice</b><small>Mathematics · Chapter 4</small></span><span className="live-dot" /></div><div className="exam-answer"><b>C</b><span>Correct answer selected</span><Check size={15} /></div></div><span className="scribble scribble-one">〰</span><span className="scribble scribble-two">〰</span></div>
    </section>

    <section className="role-strip" aria-label="Built for every role"><div className="role-strip-inner"><p>For every role in your<br />learning community</p><span><GraduationCap /> Learners</span><span><UsersRound /> Educators</span><span><Landmark /> Academic Leaders</span><span><Settings2 /> Operations Teams</span></div></section>

    <section className="section features" id="platform">
      <div className="section-heading centered"><span className="kicker">THE A-SET PLATFORM</span><h2>Everything your institution needs<br />to work in sync<span className="underline" /></h2><p>Bring learning, teaching, assessment, and institution operations together in one flexible platform.</p></div>
      <div className="feature-list">{features.map((item, i) => { const Icon = item.icon; return <article className="feature-row" key={item.title}><div className={`feature-icon ${item.tone}`}><Icon /></div><div className="feature-copy"><span className="feature-number">0{i + 1} / PLATFORM</span><h3>{item.title}</h3><p>{item.copy}</p></div><Photo scene={item.scene} className="feature-photo" /></article>; })}</div>
    </section>

    <section className="section connected">
      <div className="section-top"><div><span className="kicker kicker-light">ONE PLACE, WORKING TOGETHER</span><h2>One <em>connected</em><br />learning experience</h2></div><p>A-set brings learning, teaching, and assessment together in one place — simple, flexible, and built for institutions of every size.</p></div>
      <div className="experience-grid">{experiences.map((item) => { const Icon = item.icon; return <article className={`experience-card ${item.tint}`} key={item.title}><div className="experience-image"><Photo scene={item.scene} /></div><div className="experience-title"><Icon /><h3>{item.title}</h3><ArrowDownRight className="card-arrow" /></div><p>{item.copy}</p></article>; })}</div>
      <div className="connected-foot"><span><Layers3 size={17} /> Connected tools. Clearer days.</span><span>Learning flows better when everything works together.</span></div>
    </section>

    <section className="section people">
      <div className="section-top"><div><span className="kicker kicker-light">DESIGNED AROUND YOUR COMMUNITY</span><h2>Designed around the <em>people</em><br />who make learning happen</h2></div><p>A-set supports every key role in your institution with the right tools, the right view, and a smoother way to work together.</p></div>
      <div className="people-grid">{roles.map((role) => { const Icon = role.icon; return <article className="person-card" key={role.title}><Photo scene={role.scene} /><div className="person-title"><Icon /><h3>{role.title}</h3></div><p>{role.copy}</p><a href="/how-it-works" aria-label={`Learn more for ${role.title}`}><ArrowRight size={18} /></a></article>; })}</div>
    </section>

    <section className="section setup" id="how-it-works"><div className="section-top setup-top"><div><span className="kicker">A SIMPLE WAY TO GET STARTED</span><h2>From setup to <em>insight</em><span className="underline" /></h2></div><p>Get your institution up and running, organize your people and learning, deliver teaching and assessments, and turn activity into clear insights.</p></div><div className="steps-grid">{steps.map((step, i) => { const Icon = step.icon; return <article className={`step-card ${step.tint}`} key={step.title}><span className="step-number">0{i + 1}</span><Icon className="step-icon" /><h3>{step.title}</h3><p>{step.copy}</p>{i < steps.length - 1 && <ArrowRight className="step-arrow" />}</article>; })}</div><div className="steps-link"><a href="/how-it-works">See how A-set works <ArrowRight size={16} /></a></div></section>

    <section className="section fit"><div className="fit-copy"><span className="kicker kicker-light">FLEXIBLE BY DESIGN</span><h2>Built to fit <em>your</em><br />institution</h2><p>Use A-set with its standard setup for a fast rollout, or tailor it to match your institution’s unique structure, policies, and workflows.</p><ul><li><Check /> Start with a proven foundation</li><li><Check /> Adapt roles and academic structures</li><li><Check /> Grow at your institution’s pace</li></ul><a className="button button-lime" href="/contact#demo">Request a demo <ArrowRight size={16} /></a></div><div className="fit-photo-wrap"><Photo scene="teacher" className="fit-photo" /><div className="fit-caption"><span className="play-icon">▶</span><span><b>One platform, your way</b><small>Made to fit your learning community</small></span></div><span className="fit-chip"><Check size={15} /> Flexible setup</span></div></section>

    <section className="section community"><div className="community-copy"><span className="kicker kicker-light">BETTER, TOGETHER</span><h2>Bring your learning<br />community <em>together.</em></h2><p>Unite learners, educators, and teams in one ecosystem. Collaborate, teach, learn, and grow — with A-set.</p><a className="button button-lime" href="/contact#demo">Request a demo <ArrowRight size={16} /></a></div><div className="community-image"><Photo scene="hero" /><div className="community-badge"><UsersRound /><span><b>One community</b><small>Connected through learning</small></span></div></div></section>

    <footer className="site-footer"><div className="footer-top"><div className="footer-brand"><Brand light /><p>One platform for every<br />learning community.</p><small>© 2026 A-set. All rights reserved.</small></div><div className="footer-col"><b>Platform</b><a href="#platform">Features</a><a href="#platform">For educators</a><a href="#platform">For academic leaders</a><a href="#platform">Assessments & CBT</a></div><div className="footer-col"><b>How it works</b><a href="/how-it-works">Overview</a><a href="/how-it-works">Set up</a><a href="/how-it-works">Roles & teams</a><a href="/how-it-works">Measure impact</a></div><div className="footer-col"><b>Contact & Help</b><a href="/contact">Contact us</a><a href="/contact#faq">Help center</a><a href="/contact#faq">FAQs</a><a href="/contact">Community</a></div><div className="footer-actions"><a className="button button-footer" href={signInUrl}>Sign in</a><a className="button button-lime" href="/contact#demo">Request a demo <ArrowRight size={15} /></a></div></div><div className="footer-bottom"><span>Academic Set — a connected space for education.</span><span><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/accessibility">Accessibility</a><a href="/contact">Contact</a></span><a className="back-top" href="#top">Back to top ↑</a></div></footer>
  </main>;
}






