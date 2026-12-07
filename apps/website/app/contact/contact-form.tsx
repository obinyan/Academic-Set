"use client";
import { useState, type FormEvent } from "react";
import { Send } from "lucide-react";

export default function ContactForm() {
  const [notice, setNotice] = useState("");
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!event.currentTarget.reportValidity()) return;
    setNotice("The form is ready for your support inbox connection. No message was sent.");
  }
  return <form onSubmit={handleSubmit}>
    <div className="form-grid">
      <label>Your name <b>*</b><input name="name" type="text" placeholder="Your full name" required/></label>
      <label>Work email <b>*</b><input name="email" type="email" placeholder="you@institution.org" required/></label>
      <label>Institution <b>*</b><input name="institution" type="text" placeholder="Your institution name" required/></label>
      <label>What can we help with? <b>*</b><select name="topic" defaultValue="" required><option value="" disabled>Select a topic</option><option>Request a demo</option><option>Platform support</option><option>General enquiry</option></select></label>
      <label className="form-message">Message <b>*</b><textarea name="message" placeholder="Tell us a little about how we can help…" rows={5} required/></label>
    </div>
    <button className="button button-lime form-submit" type="submit">Send message <Send size={15}/></button>
    <small className="form-note" aria-live="polite">{notice || "Fields marked * are required."}</small>
  </form>;
}
