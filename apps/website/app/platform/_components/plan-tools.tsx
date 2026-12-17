"use client";
// Plans: Standard (anyone can sign up) and Licensed (unlocked with an A-set licence key).
import { useEffect, useState } from "react";
import { Check, KeyRound, Lock, Plus, X } from "lucide-react";
import { allLicenceKeys, applyLicenceKey, hasFeature, issueLicenceKey, planOf, type Feature, type LicenceKey , serverAction } from "@/lib/store";
import { useSession } from "./session";
import { Empty } from "./base";

const FEATURES: { label: string; standard: boolean }[] = [
  { label: "General admin, subject teachers, class teachers and students", standard: true },
  { label: "Mocks, school tests, marking and results", standard: true },
  { label: "Attendance, timetables, classwork, resources, messages", standard: true },
  { label: "Finance records and reports", standard: true },
  { label: "Year admins (year-group management)", standard: false },
  { label: "Exam board: formal exams, approvals, exam results", standard: false },
  { label: "Live exam monitoring", standard: false },
];

export function PlanSettings() {
  const { institution, user } = useSession();
  const [key, setKey] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  if (!institution || !user?.roles.includes("admin")) return <Empty>Sign in as a general admin to manage your plan.</Empty>;
  const plan = planOf(institution);
  return <div className="plan">
    <div className="plan-current"><span className={`plan-badge ${plan}`}>{plan === "licensed" ? "Licensed plan" : "Standard plan"}</span>
      <p>{plan === "licensed" ? `Licence key ${institution.licenceKey ?? "on file"}. All features are unlocked.` : "For smaller institutions. You (the general admin) handle year-group and exam duties."}</p></div>
    <table className="role-table plan-table"><thead><tr><th>Feature</th><th>Standard</th><th>Licensed</th></tr></thead>
      <tbody>{FEATURES.map((f) => <tr key={f.label}><td>{f.label}</td><td>{f.standard ? <Check className="yes" /> : <X className="no" />}</td><td><Check className="yes" /></td></tr>)}</tbody></table>
    {plan === "standard" && <form className="inline-form" onSubmit={async (e) => { e.preventDefault(); const r = await serverAction<ReturnType<typeof applyLicenceKey>>("applyLicenceKey", key); setMsg(r.ok ? { ok: true, text: "Licence key accepted. Your institution is now on the Licensed plan." } : { ok: false, text: r.error }); if (r.ok) setKey(""); }}>
      <input value={key} onChange={(e) => setKey(e.target.value)} placeholder="Licence key, e.g. ASET-XXXX-XXXX-XXXX" aria-label="Licence key" />
      <button type="submit" className="role-primary-action as-button" disabled={!key.trim()}><KeyRound /> Apply key</button>
    </form>}
    {plan === "standard" && <p className="form-note">Larger institutions get a licence key from A-set. <a href="/contact#demo">Contact A-set</a> to request one.</p>}
    {msg && <p className={`auth-status ${msg.ok ? "ok" : ""}`}>{msg.text}</p>}
  </div>;
}

/** Shown instead of a feature the institution's plan doesn't include. */
export function FeatureGate({ feature, children, title }: { feature: Feature; children: React.ReactNode; title: string }) {
  const { institution } = useSession();
  if (!institution || hasFeature(institution, feature)) return <>{children}</>;
  return <div className="locked"><Lock /><div><b>{title}: Licensed plan only</b><p>Your institution is on the Standard plan, so you handle these duties as general admin. Add a licence key in <a href="/platform/admin/settings">Settings</a> to unlock it.</p></div></div>;
}

export function PlanLabel() {
  const { institution } = useSession();
  if (!institution) return null;
  return <small className="badge-pill">{planOf(institution) === "licensed" ? "Licensed" : "Standard"}</small>;
}

// ---------- A-set side (developer tools until there's an A-set owner console) ----------

export function LicenceKeyIssuer() {
  const [label, setLabel] = useState("");
  const [keys, setKeys] = useState<LicenceKey[]>([]);
  const refresh = () => setKeys(allLicenceKeys());
  useEffect(refresh, []);
  return <div className="years-tool">
    <form className="inline-form" onSubmit={(e) => { e.preventDefault(); issueLicenceKey(label); setLabel(""); refresh(); }}>
      <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Who it’s for, e.g. Bright Future College" aria-label="Label" />
      <button type="submit" className="role-primary-action as-button"><Plus /> Issue licence key</button>
    </form>
    {keys.length ? <table className="role-table"><thead><tr><th>Key</th><th>For</th><th>Status</th></tr></thead>
      <tbody>{keys.map((k) => <tr key={k.key}><td><code>{k.key}</code></td><td>{k.label}</td><td>{k.usedBy ? <span className="status-pill approved">Used</span> : <span className="status-pill">Unused</span>}</td></tr>)}</tbody></table>
      : <p className="dev-note">No keys issued yet.</p>}
  </div>;
}
