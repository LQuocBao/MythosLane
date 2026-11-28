"use client";

import React, { useState } from "react";
import { CheckCircle2 } from "lucide-react";

export default function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;

    setSubmitting(true);
    try {
      await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storySlug: "contact-inquiry",
          storyTitle: `Contact Inquiry from ${name.trim()}`,
          reason: `[${email.trim()}] ${message.trim()}`,
          reporterName: name.trim(),
          status: "Open",
          priority: "Medium",
        }),
      }).catch(() => {});
    } finally {
      setSubmitting(false);
      setSubmitted(true);
      setName("");
      setEmail("");
      setMessage("");
    }
  };

  if (submitted) {
    return (
      <div className="p-6 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/60 dark:bg-emerald-950/30 text-center space-y-2">
        <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
        <h3 className="text-sm font-bold text-[var(--foreground)]">
          Thank you for reaching out!
        </h3>
        <p className="text-xs text-[var(--muted-text)]">
          Your message has been received by the Mythos Lane editorial desk. We
          typically respond within 1–2 business days.
        </p>
        <button
          type="button"
          onClick={() => setSubmitted(false)}
          className="mt-2 px-4 py-1.5 text-xs font-semibold rounded-lg border border-[var(--card-border)] hover:bg-[var(--card-bg)] transition-colors cursor-pointer"
        >
          Send Another Message
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3.5 p-5 rounded-xl border border-[var(--card-border)] bg-[var(--card-bg)]"
    >
      <h3 className="text-sm font-bold uppercase tracking-tight">
        Send a Message
      </h3>
      <div>
        <label
          htmlFor="contact-name"
          className="block text-xs font-medium text-[var(--muted-text)] mb-1"
        >
          Your Name
        </label>
        <input
          id="contact-name"
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Jack Thomson"
          className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--card-border)] bg-transparent focus:outline-none focus:ring-2 focus:ring-amber-500"
        />
      </div>

      <div>
        <label
          htmlFor="contact-email"
          className="block text-xs font-medium text-[var(--muted-text)] mb-1"
        >
          Email Address
        </label>
        <input
          id="contact-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="jack@example.com.au"
          className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--card-border)] bg-transparent focus:outline-none focus:ring-2 focus:ring-amber-500"
        />
      </div>

      <div>
        <label
          htmlFor="contact-message"
          className="block text-xs font-medium text-[var(--muted-text)] mb-1"
        >
          Story Pitch / Message
        </label>
        <textarea
          id="contact-message"
          rows={4}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell us your story or question..."
          className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--card-border)] bg-transparent focus:outline-none focus:ring-2 focus:ring-amber-500"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full py-2.5 bg-[#221f1d] text-white text-xs font-bold rounded-lg hover:opacity-90 transition-opacity disabled:opacity-60 cursor-pointer"
      >
        {submitting ? "Sending..." : "Submit Message"}
      </button>
    </form>
  );
}
