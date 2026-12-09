"use client";
// Shared building blocks for the workspace tools.
import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { institutionContent } from "@/lib/demo-store";
import { useSession } from "./session";

/** The signed-in user's institution data (tests, years, subjects, messages, placements, attempts, attendance). */
export function useContent() {
  const session = useSession();
  const content = session.institution ? institutionContent(session.institution.id) : { assessments: [], years: [], subjects: [], messages: [], assignments: [], attempts: [], attendance: [], lessons: [], tasks: [], submissions: [], feeItems: [], payments: [], incidents: [], dms: [], resources: [], notes: [], groups: [], groupPosts: [], classLeads: [], events: [], recordRequests: [], guardianLinks: [], notices: [] };
  return { ...session, ...content };
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  // Rendered on <body>: panels use backdrop-filter, which would otherwise trap a fixed overlay inside the panel.
  return createPortal(<div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
    <div className="modal-card" role="dialog" aria-modal="true" aria-label={title}>
      <div className="modal-head"><h2>{title}</h2><button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X /></button></div>
      {children}
    </div>
  </div>, document.body);
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="platform-empty"><span>{children}</span></div>;
}
