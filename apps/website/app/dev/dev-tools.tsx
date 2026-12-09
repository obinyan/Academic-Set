"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Compass, Database, LogIn, RotateCcw } from "lucide-react";
import { DEMO_ACCOUNTS, DEMO_INSTITUTION, DEMO_PASSWORD, devSignInAs, loadDemoData, resetAll, ROLE_HOME, ROLE_LABEL, signOut } from "@/lib/demo-store";
import { PLATFORM_PAGES } from "../platform/_components/dev-navigator";
import { LicenceKeyIssuer } from "../platform/_components/plan-tools";
import { useSession } from "../platform/_components/session";

type PageGroup = { group: string; items: { label: string; href: string }[] };

export default function DevTools({ sections }: { sections: PageGroup[] }) {
  const router = useRouter();
  const { user, role, institution } = useSession();
  const [note, setNote] = useState("");

  return <main className="dev-page">
    <header><span className="auth-eyebrow">DEVELOPMENT ONLY</span><h1><Compass /> A-set developer tools</h1><p>Open any page without signing in, load sample accounts, and test each role. This page and the floating DEV button don't exist on the live site.</p></header>

    <section className="dev-card">
      <h2>Every page</h2>
      <div className="dev-links">{PLATFORM_PAGES.map((g) => <div key={g.group}><small>{g.group}</small>{g.items.map((p) => <a key={p.href} href={p.href}>{p.label}<span>{p.href}</span></a>)}</div>)}</div>
    </section>

    <section className="dev-card">
      <h2>Every workspace section</h2>
      <div className="dev-links six">{sections.map((g) => <div key={g.group}><small>{g.group}</small>{g.items.map((p) => <a key={p.href} href={p.href}>{p.label}</a>)}</div>)}</div>
    </section>

    <section className="dev-card">
      <h2><Database /> Sample data</h2>
      <p>Creates <b>A-set Demo Academy</b> with one account for every role. Data is saved in this browser only.</p>
      <div className="dev-actions">
        <button type="button" className="role-primary-action" onClick={() => { loadDemoData(); setNote("Demo institution loaded."); }}>Load demo institution</button>
        <button type="button" className="dev-secondary" onClick={() => signOut()}>Sign out</button>
        <button type="button" className="dev-secondary danger" onClick={() => resetAll()}><RotateCcw /> Clear all sample data</button>
      </div>
      {note && <p className="auth-status ok">{note}</p>}
      <p className="dev-current">Currently: {user ? <><b>{user.name}</b> as {role ? ROLE_LABEL[role] : "—"} ({institution?.name})</> : "not signed in"}</p>
      <div className="role-table-wrap"><table className="role-table">
        <thead><tr><th>Role</th><th>Email</th><th>Password</th><th></th></tr></thead>
        <tbody>{DEMO_ACCOUNTS.map((a) => <tr key={a.role}>
          <td>{ROLE_LABEL[a.role]}{a.roles.length > 1 && <small className="dev-note"> (also {a.roles.filter((r) => r !== a.role).map((r) => ROLE_LABEL[r]).join(", ")})</small>}</td>
          <td><code>{a.email}</code></td><td><code>{DEMO_PASSWORD}</code></td>
          <td><button type="button" className="dev-secondary" onClick={() => { if (devSignInAs(a.role)) router.push(ROLE_HOME[a.role]); else setNote("Load the demo institution first."); }}><LogIn /> Open as</button></td>
        </tr>)}</tbody>
      </table></div>
      <p className="dev-note">Institution code <code>{DEMO_INSTITUTION.code}</code> · Teacher access code <code>{DEMO_INSTITUTION.teacherCode}</code> · Student access code <code>{DEMO_INSTITUTION.studentCode}</code></p>
    </section>
    <section className="dev-card">
      <h2>Licence keys (A-set side)</h2>
      <p>Stand-in for the A-set owner console: issue keys that move an institution from the Standard to the Licensed plan. An admin enters the key at sign-up or in Settings → Plan & licence.</p>
      <LicenceKeyIssuer />
    </section>
  </main>;
}
