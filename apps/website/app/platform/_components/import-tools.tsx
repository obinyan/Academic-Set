"use client";
// Bulk import of students and staff from a CSV file (Excel and Google Sheets can both save as CSV).
import { useMemo, useState } from "react";
import { Download, FileUp, Upload } from "lucide-react";
import { bulkImport, existingEmails, type ImportResult, type ImportRow } from "@/lib/demo-store";
import { Modal, useContent } from "./base";

type Who = "students" | "staff";
const ROLE_WORDS: Record<string, ImportRow["role"]> = { student: "student", "class teacher": "class-teacher", "class-teacher": "class-teacher", "subject teacher": "subject-teacher", "subject-teacher": "subject-teacher", teacher: "subject-teacher" };
const TEMPLATE: Record<Who, string> = {
  students: "name,email,year,class\nAda Obi,ada.obi@example.com,Year 10,10A\n",
  staff: "name,email,role,year,class\nMr Bello,bello@example.com,class teacher,Year 10,10B\nMrs Okafor,okafor@example.com,subject teacher,,\n",
};

/** Minimal CSV parser: commas, quoted fields with "" escapes, CRLF or LF. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') q = false; else cell += ch; }
    else if (ch === '"') q = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.map((r) => r.map((c) => c.trim())).filter((r) => r.some(Boolean));
}

type Checked = ImportRow & { line: number; problems: string[]; warnings: string[] };

function download(name: string, text: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const csvCell = (v = "") => /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;

export function ImportButton({ who }: { who: Who }) {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className="header-btn light" onClick={() => setOpen(true)}><FileUp /> Import from spreadsheet</button>
    {open && <Modal title={`Import ${who}`} onClose={() => setOpen(false)}><ImportFlow who={who} /></Modal>}
  </>;
}

function ImportFlow({ who }: { who: Who }) {
  const { years } = useContent();
  const [text, setText] = useState("");
  const [createMissing, setCreateMissing] = useState(true);
  const [done, setDone] = useState<ImportResult[] | null>(null);
  const [error, setError] = useState("");

  const rows = useMemo<Checked[]>(() => {
    const grid = parseCsv(text);
    if (!grid.length) return [];
    const head = grid[0].map((h) => h.toLowerCase());
    const hasHead = head.includes("email");
    const col = (name: string, fallback: number) => hasHead ? head.findIndex((h) => h === name || h.startsWith(name)) : fallback;
    const ci = who === "students" ? { name: col("name", 0), email: col("email", 1), role: -1, year: col("year", 2), cls: col("class", 3) } : { name: col("name", 0), email: col("email", 1), role: col("role", 2), year: col("year", 3), cls: col("class", 4) };
    const taken = existingEmails(); const seen = new Set<string>();
    return grid.slice(hasHead ? 1 : 0).map((r, i) => {
      const get = (k: number) => (k >= 0 ? r[k] ?? "" : "");
      const roleWord = get(ci.role).toLowerCase();
      const role: ImportRow["role"] = who === "students" ? "student" : ROLE_WORDS[roleWord] ?? "subject-teacher";
      const row: Checked = { line: i + (hasHead ? 2 : 1), name: get(ci.name), email: get(ci.email), role, yearGroup: get(ci.year) || undefined, className: get(ci.cls) || undefined, problems: [], warnings: [] };
      const e = row.email.toLowerCase();
      if (!row.name) row.problems.push("Missing name");
      if (!row.email) row.problems.push("Missing email");
      else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(row.email)) row.problems.push("Email doesn’t look right");
      else if (taken.has(e)) row.problems.push("Already has an account");
      else if (seen.has(e)) row.problems.push("Duplicate in this file");
      seen.add(e);
      if (who === "staff" && roleWord && !ROLE_WORDS[roleWord]) row.problems.push(`Unknown role “${get(ci.role)}” (use class teacher or subject teacher)`);
      if (who === "students" && (!row.yearGroup || !row.className)) row.warnings.push("No class — place them later");
      if (row.role === "class-teacher" && (!row.yearGroup || !row.className)) row.warnings.push("No class given — assign later");
      if (row.yearGroup && row.className) {
        const y = years.find((x) => x.name.toLowerCase() === row.yearGroup!.toLowerCase());
        const known = y?.classes.some((c) => c.toLowerCase() === row.className!.toLowerCase());
        if (!known) row.warnings.push(createMissing ? `Will create ${y ? "class" : "year and class"} ${row.yearGroup} ${row.className}` : `${row.yearGroup} ${row.className} doesn’t exist — won’t be placed`);
      }
      return row;
    });
  }, [text, who, years, createMissing]);

  const good = rows.filter((r) => !r.problems.length), bad = rows.length - good.length;

  if (done) return <div className="admin-form modal-form import-flow">
    <p className="auth-status ok">{done.length} {done.length === 1 ? "account" : "accounts"} created.</p>
    <p className="form-note">Download the login details now — each person signs in with their email and the temporary password, and should change it from Profile. This file is shown only once.</p>
    <button type="button" className="role-primary-action" onClick={() => download(`a-set-${who}-logins.csv`, "name,email,role,year,class,temporary password\n" + done.map((r) => [r.name, r.email, r.role, r.yearGroup ?? "", r.className ?? "", r.password].map(csvCell).join(",")).join("\n") + "\n")}><Download /> Download login details</button>
  </div>;

  return <div className="admin-form modal-form import-flow">
    <p className="form-note">Save your spreadsheet as CSV (Excel: File → Save As → CSV; Google Sheets: File → Download → CSV). Columns: {who === "students" ? "name, email, year, class" : "name, email, role (class teacher / subject teacher), year, class"}.</p>
    <div className="import-actions">
      <button type="button" className="dev-secondary" onClick={() => download(`a-set-${who}-template.csv`, TEMPLATE[who])}><Download /> Template</button>
      <label className="dev-secondary file-pick"><Upload /> Choose CSV file<input type="file" accept=".csv,text/csv" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setText(await f.text()); }} /></label>
    </div>
    <label>Or paste rows<textarea className="q-prompt" rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder={TEMPLATE[who]} /></label>
    {rows.length > 0 && <>
      <label className="check-row"><input type="checkbox" checked={createMissing} onChange={(e) => setCreateMissing(e.target.checked)} /> Create years and classes that don’t exist yet</label>
      <p className="q-total">{good.length} ready · {bad} with problems (skipped)</p>
      <div className="role-table-wrap import-preview"><table className="role-table">
        <thead><tr><th>Row</th><th>Name</th><th>Email</th>{who === "staff" && <th>Role</th>}<th>Class</th><th>Check</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.line} className={r.problems.length ? "row-bad" : ""}><td>{r.line}</td><td>{r.name || "—"}</td><td>{r.email || "—"}</td>{who === "staff" && <td>{r.role === "class-teacher" ? "Class teacher" : "Subject teacher"}</td>}<td>{[r.yearGroup, r.className].filter(Boolean).join(" ") || "—"}</td>
          <td>{r.problems.length ? <span className="status-pill in-review">{r.problems.join("; ")}</span> : r.warnings.length ? <small className="muted">{r.warnings.join("; ")}</small> : <span className="status-pill approved">OK</span>}</td></tr>)}</tbody>
      </table></div>
      <button type="button" className="role-primary-action" disabled={!good.length} onClick={() => { const r = bulkImport(good.map(({ name, email, role, yearGroup, className }) => ({ name, email, role, yearGroup, className })), createMissing); if (r.ok) setDone(r.value); else setError(r.error); }}>Import {good.length} {good.length === 1 ? "person" : "people"}</button>
      {error && <p className="auth-status">{error}</p>}
    </>}
  </div>;
}
