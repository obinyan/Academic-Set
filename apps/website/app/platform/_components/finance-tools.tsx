"use client";
// Finance: fees, balances and RECORDS of payments. Money is never paid through A-set — payments are made
// outside (bank/mobile transfer, cheque, cash, POS) and the admin records them here. Transfers and cheques
// stay "pending" until the admin verifies them.
import { useState, type FormEvent } from "react";
import { BadgeCheck, Plus, Trash2, Wallet } from "lucide-react";
import { createFeeItem, deleteFeeItem, deletePayment, feesForStudent, PENDING_METHODS, recordPayment, verifyPayment, type PaymentMethod } from "@/lib/demo-store";
import { Empty, Modal, useContent } from "./base";
import { usePlacement } from "./people-tools";

const METHOD: Record<PaymentMethod, string> = { cash: "Cash", "bank-transfer": "Bank transfer", "mobile-transfer": "Mobile transfer", cheque: "Cheque", card: "Card (POS)", other: "Other" };
const today = () => new Date().toISOString().slice(0, 10);

function useMoney() {
  const { institution } = useContent();
  const sym = institution?.currency || "₦";
  return (n: number) => `${sym}${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}

/** Billed, verified paid, pending and balance per student. */
function useBalances() {
  const { feeItems, payments, assignments } = useContent();
  const { people, placementOf } = usePlacement();
  return people.filter((p) => p.roles.includes("student")).map((u) => {
    const fees = feesForStudent(feeItems, assignments, u.id);
    const billed = fees.reduce((t, f) => t + f.amount, 0);
    const mine = payments.filter((p) => p.studentId === u.id);
    const paid = mine.filter((p) => p.status === "verified").reduce((t, p) => t + p.amount, 0);
    const pending = mine.filter((p) => p.status === "pending").reduce((t, p) => t + p.amount, 0);
    return { u, place: placementOf(u.id), fees, billed, paid, pending, balance: Math.max(0, billed - paid) };
  });
}

export function FinanceValue({ of }: { of: "collected" | "outstanding" | "pending" }) {
  const { payments, user } = useContent();
  const money = useMoney();
  const rows = useBalances();
  if (!user) return <>—</>;
  if (of === "collected") return <>{money(payments.filter((p) => p.status === "verified").reduce((t, p) => t + p.amount, 0))}</>;
  if (of === "outstanding") return <>{money(rows.reduce((t, r) => t + r.balance, 0))}</>;
  return <>{payments.filter((p) => p.status === "pending").length}</>;
}

// ---------- fees ----------

export function FeeItemsTool() {
  const { feeItems, years, payments } = useContent();
  const money = useMoney();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  return <div className="years-tool">
    <div className="q-add"><span className="q-total">{feeItems.length} fees</span><button type="button" className="role-primary-action as-button" onClick={() => setOpen(true)}><Plus /> Add fee</button></div>
    {feeItems.length ? <div className="role-table-wrap"><table className="role-table">
      <thead><tr><th>Fee</th><th>Term</th><th>Applies to</th><th>Amount</th><th>Due</th><th>Payments</th><th></th></tr></thead>
      <tbody>{feeItems.map((f) => <tr key={f.id}><td><b>{f.name}</b></td><td>{f.term || "—"}</td><td>{f.yearGroup ?? "All students"}</td><td>{money(f.amount)}</td><td>{f.dueDate ?? "—"}</td><td>{payments.filter((p) => p.feeItemId === f.id).length}</td>
        <td><button type="button" className="icon-btn" aria-label={`Remove ${f.name}`} onClick={() => { const r = deleteFeeItem(f.id); setError(r.ok ? "" : r.error); }}><Trash2 /></button></td></tr>)}</tbody>
    </table></div> : <Empty>No fees yet. Add fees like tuition or lab fees, for everyone or for one year group.</Empty>}
    {error && <p className="auth-status">{error}</p>}
    {open && <Modal title="Add fee" onClose={() => setOpen(false)}>
      <form className="admin-form modal-form" onSubmit={(e: FormEvent<HTMLFormElement>) => {
        e.preventDefault(); const d = new FormData(e.currentTarget);
        const r = createFeeItem({ name: String(d.get("name")), amount: Number(d.get("amount")), term: String(d.get("term")), yearGroup: String(d.get("year")), dueDate: String(d.get("due")) });
        if (!r.ok) setError(r.error); else { setError(""); setOpen(false); }
      }}>
        <label>Fee name<input name="name" placeholder="e.g. Tuition" required /></label>
        <div className="form-row"><label>Amount<input name="amount" type="number" min={1} step="0.01" required /></label><label>Term<input name="term" placeholder="e.g. First term" /></label></div>
        <div className="form-row">
          <label>Applies to<select name="year" className="select"><option value="">All students</option>{years.map((y) => <option key={y.id} value={y.name}>{y.name} only</option>)}</select></label>
          <label>Due date (optional)<input name="due" type="date" /></label>
        </div>
        <button type="submit" className="role-primary-action">Add fee</button>
      </form>
    </Modal>}
  </div>;
}

// ---------- balances & payments ----------

export function StudentBalances() {
  const rows = useBalances();
  const money = useMoney();
  const [payFor, setPayFor] = useState<string | null>(null);
  if (!rows.length) return <Empty>No students yet.</Empty>;
  const target = rows.find((r) => r.u.id === payFor);
  return <>
    <div className="role-table-wrap"><table className="role-table">
      <thead><tr><th>Student</th><th>Class</th><th>Billed</th><th>Paid</th><th>Pending</th><th>Balance</th><th></th></tr></thead>
      <tbody>{rows.map((r) => <tr key={r.u.id}><td><b>{r.u.name}</b></td><td>{r.place ? `${r.place.className}` : "—"}</td><td>{money(r.billed)}</td><td>{money(r.paid)}</td><td>{r.pending ? money(r.pending) : "—"}</td>
        <td>{r.balance ? <span className="status-pill in-review">{money(r.balance)}</span> : <span className="status-pill approved">Paid up</span>}</td>
        <td><button type="button" className="dev-secondary" disabled={!r.fees.length} onClick={() => setPayFor(r.u.id)}><Wallet /> Record a payment</button></td></tr>)}</tbody>
    </table></div>
    {target && <Modal title={`Record payment · ${target.u.name}`} onClose={() => setPayFor(null)}><PaymentForm studentId={target.u.id} onDone={() => setPayFor(null)} /></Modal>}
  </>;
}

function PaymentForm({ studentId, onDone }: { studentId: string; onDone: () => void }) {
  const { feeItems, assignments, payments } = useContent();
  const money = useMoney();
  const fees = feesForStudent(feeItems, assignments, studentId);
  const [picked, setFee] = useState("");
  // Fees load after the first render, so fall back to the first one rather than storing it up front.
  const fee = fees.some((x) => x.id === picked) ? picked : fees[0]?.id ?? "";
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [error, setError] = useState("");
  const f = fees.find((x) => x.id === fee);
  const paidOnFee = payments.filter((p) => p.studentId === studentId && p.feeItemId === fee).reduce((t, p) => t + p.amount, 0);
  const remaining = f ? Math.max(0, f.amount - paidOnFee) : 0;
  return <form className="admin-form modal-form" onSubmit={(e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const d = new FormData(e.currentTarget);
    const r = recordPayment({ studentId, feeItemId: fee, amount: Number(d.get("amount")), method, date: String(d.get("date")), reference: String(d.get("ref")) });
    if (!r.ok) setError(r.error); else onDone();
  }}>
    <label>Fee<select className="select" value={fee} onChange={(e) => setFee(e.target.value)}>{fees.map((x) => <option key={x.id} value={x.id}>{x.name} · {x.term} · {money(x.amount)}</option>)}</select></label>
    <p className="form-note">{f ? `${money(paidOnFee)} recorded so far on this fee · ${money(remaining)} left.` : ""}</p>
    <div className="form-row"><label>Amount<input key={fee} name="amount" type="number" min={1} step="0.01" defaultValue={remaining || undefined} required /></label><label>Date<input name="date" type="date" defaultValue={today()} max={today()} required /></label></div>
    <div className="access-segment small methods" role="radiogroup" aria-label="Payment method">{(Object.keys(METHOD) as PaymentMethod[]).map((m) => <button type="button" key={m} role="radio" aria-checked={method === m} className={method === m ? "active" : ""} onClick={() => setMethod(m)}>{METHOD[m]}</button>)}</div>
    <label>Reference (optional)<input name="ref" placeholder="Receipt, transfer or cheque number" /></label>
    <p className="form-note">Record a payment the student has already made outside A-set. A-set never takes payments.{PENDING_METHODS.includes(method) ? <> Transfers and cheques are saved as <b>pending</b> until you verify the money has arrived or cleared.</> : null}</p>
    <button type="submit" className="role-primary-action">Save payment record</button>
    {error && <p className="auth-status">{error}</p>}
  </form>;
}

export function PaymentsTable({ pendingOnly = false }: { pendingOnly?: boolean }) {
  const { payments, feeItems } = useContent();
  const { byId } = usePlacement();
  const money = useMoney();
  const list = payments.filter((p) => !pendingOnly || p.status === "pending").sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  if (!list.length) return <Empty>{pendingOnly ? "Nothing waiting to be verified." : "No payments recorded."}</Empty>;
  return <div className="role-table-wrap"><table className="role-table">
    <thead><tr><th>Date</th><th>Student</th><th>Fee</th><th>Amount</th><th>Method</th><th>Reference</th><th>Status</th><th></th></tr></thead>
    <tbody>{list.map((p) => <tr key={p.id}><td>{p.date}</td><td><b>{byId(p.studentId)?.name ?? "—"}</b></td><td>{feeItems.find((f) => f.id === p.feeItemId)?.name ?? "—"}</td><td>{money(p.amount)}</td><td>{METHOD[p.method]}</td><td>{p.reference ?? "—"}</td>
      <td><span className={`status-pill ${p.status === "verified" ? "approved" : "in-review"}`}>{p.status === "verified" ? "Verified" : "Pending"}</span></td>
      <td><span className="row-actions">{p.status === "pending" && <button type="button" className="approve-btn" onClick={() => verifyPayment(p.id)}><BadgeCheck /> Verify</button>}<button type="button" className="icon-btn" aria-label="Delete payment" onClick={() => deletePayment(p.id)}><Trash2 /></button></span></td></tr>)}</tbody>
  </table></div>;
}

// ---------- student ----------

/** Fee balance for one student (guardian overview). */
export function useBalanceFor(studentId?: string) {
  const { feeItems, payments, assignments } = useContent();
  const money = useMoney();
  if (!studentId) return "—";
  const billed = feesForStudent(feeItems, assignments, studentId).reduce((t, f) => t + f.amount, 0);
  const paid = payments.filter((p) => p.studentId === studentId && p.status === "verified").reduce((t, p) => t + p.amount, 0);
  return money(Math.max(0, billed - paid));
}

export function MyFees({ childId }: { childId?: string } = {}) {
  const { feeItems, payments, assignments, user } = useContent();
  const money = useMoney();
  if (!user) return null;
  const sid = childId ?? user.id;
  const fees = feesForStudent(feeItems, assignments, sid);
  if (!fees.length) return <Empty>{childId ? "No fees have been set yet." : "No fees have been set for you."}</Empty>;
  const mine = payments.filter((p) => p.studentId === sid);
  const billed = fees.reduce((t, f) => t + f.amount, 0), paid = mine.filter((p) => p.status === "verified").reduce((t, p) => t + p.amount, 0);
  return <>
    <div className="mini-stats four"><div><span>Total fees<b>{money(billed)}</b></span></div><div><span>Paid (confirmed)<b>{money(paid)}</b></span></div><div><span>Being checked<b>{money(mine.filter((p) => p.status === "pending").reduce((t, p) => t + p.amount, 0))}</b></span></div><div><span>Balance<b>{money(Math.max(0, billed - paid))}</b></span></div></div>
    <div className="role-table-wrap"><table className="role-table">
      <thead><tr><th>Fee</th><th>Term</th><th>Amount</th><th>Paid</th><th>Status</th></tr></thead>
      <tbody>{fees.map((f) => { const p = mine.filter((x) => x.feeItemId === f.id); const v = p.filter((x) => x.status === "verified").reduce((t, x) => t + x.amount, 0); const pend = p.some((x) => x.status === "pending");
        return <tr key={f.id}><td><b>{f.name}</b></td><td>{f.term || "—"}</td><td>{money(f.amount)}</td><td>{money(v)}</td><td><span className={`status-pill ${v >= f.amount ? "approved" : "in-review"}`}>{v >= f.amount ? "Paid" : pend ? "Payment being checked" : "Outstanding"}</span></td></tr>; })}</tbody>
    </table></div>
    {mine.length > 0 && <div className="role-table-wrap"><table className="role-table">
      <thead><tr><th>Date</th><th>Fee</th><th>Amount</th><th>Method</th><th>Reference</th><th>Status</th></tr></thead>
      <tbody>{mine.map((p) => <tr key={p.id}><td>{p.date}</td><td>{feeItems.find((f) => f.id === p.feeItemId)?.name ?? "—"}</td><td>{money(p.amount)}</td><td>{METHOD[p.method]}</td><td>{p.reference ?? "—"}</td><td><span className={`status-pill ${p.status === "verified" ? "approved" : "in-review"}`}>{p.status === "verified" ? "Confirmed" : "Being checked"}</span></td></tr>)}</tbody>
    </table></div>}
    <p className="form-note">Payments are never made through A-set. Pay through your institution’s usual channels (bank or mobile transfer, cheque, cash); your admin records the payment here and confirms it.</p>
  </>;
}
