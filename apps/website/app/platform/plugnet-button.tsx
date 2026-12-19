"use client";
import { Plug } from "lucide-react";

/** Messages for ?plugnet=… after coming back from PlugNet. */
export const PLUGNET_MESSAGES: Record<string, string> = {
  unavailable: "PlugNet sign-in isn’t available right now. Use your A-set password, or try again shortly.",
  expired: "That PlugNet sign-in took too long. Please try again.",
  cancelled: "PlugNet sign-in was cancelled.",
  failed: "We couldn’t finish signing you in with PlugNet. Please try again.",
  unverified: "Your PlugNet email address isn’t confirmed yet. Confirm it in your PlugNet account, then try again.",
  "no-role": "This account doesn't have access to the option you selected.",
  "linked-elsewhere": "This A-set account is already connected to a different PlugNet account. Sign in with your A-set password, or contact support.",
};

/** "Continue with PlugNet": a plain link, because the server sends the person on to PlugNet. */
export function PlugnetButton({ href, label = "Continue with PlugNet" }: { href: string; label?: string }) {
  return <a className="plugnet-btn" href={href}><span className="plugnet-mark" aria-hidden="true"><Plug /></span>{label}</a>;
}

export function OrDivider({ text = "or" }: { text?: string }) {
  return <div className="auth-or" role="separator"><span>{text}</span></div>;
}
