"use client";

import { useState } from "react";
import { CheckCircle2, Mail, Send } from "lucide-react";

export function BookingForm() {
  const [brandName, setBrandName] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [campaign, setCampaign] = useState("Brand Partnership / Sponsorship");
  const [budgetRange, setBudgetRange] = useState("$10k - $25k");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandName,
          contactName,
          email,
          campaign,
          budgetRange,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not send inquiry");
      }
      setSubmitted(true);
      setBrandName("");
      setContactName("");
      setEmail("");
      setMessage("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="rounded-xl border border-[#d8d8e0] bg-white p-8 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-[#7c3aed]" />
        <h3 className="font-display mt-3 text-xl font-bold text-[#0d0d0f]">
          Inquiry Received by Kombo&apos;s Management
        </h3>
        <p className="mx-auto mt-2 max-w-md text-sm text-[#6e6e77]">
          Your partnership brief has been logged directly in the team studio. Expect a reply within
          24–48 hours.
        </p>
        <button
          type="button"
          onClick={() => setSubmitted(false)}
          className="mt-5 rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] px-4 py-2 text-xs font-semibold text-[#0d0d0f] transition-colors hover:border-[#7c3aed] hover:bg-[#7c3aed] hover:text-white"
        >
          Send Another Inquiry
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-xl border border-[#d8d8e0] bg-white p-6 sm:p-8"
    >
      <div className="flex items-center gap-2.5 border-b border-dashed border-[#e5e5ea] pb-4">
        <Mail className="h-4 w-4 text-[#7c3aed]" />
        <h3 className="font-display text-lg font-bold text-[#0d0d0f]">
          Brand Partnerships &amp; Bookings
        </h3>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#6e6e77]">
            Brand / Agency Name *
          </label>
          <input
            required
            type="text"
            value={brandName}
            onChange={(e) => setBrandName(e.target.value)}
            placeholder="e.g. Nike Football / Ligue 1"
            className="w-full rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] px-4 py-2.5 text-sm text-[#0d0d0f] placeholder:text-[#6e6e77]/70 focus:border-[#7c3aed] focus:bg-white focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#6e6e77]">
            Your Name *
          </label>
          <input
            required
            type="text"
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            placeholder="Contact person"
            className="w-full rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] px-4 py-2.5 text-sm text-[#0d0d0f] placeholder:text-[#6e6e77]/70 focus:border-[#7c3aed] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#6e6e77]">
            Work Email *
          </label>
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@brand.com"
            className="w-full rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] px-4 py-2.5 text-sm text-[#0d0d0f] placeholder:text-[#6e6e77]/70 focus:border-[#7c3aed] focus:bg-white focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#6e6e77]">
            Campaign Type
          </label>
          <select
            value={campaign}
            onChange={(e) => setCampaign(e.target.value)}
            className="w-full rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] px-4 py-2.5 text-sm text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
          >
            <option>Brand Partnership / Sponsorship</option>
            <option>Stadium Tour / Matchday Takeover</option>
            <option>Podcast / Live Event Appearance</option>
            <option>Ambassador Deal</option>
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#6e6e77]">
            Estimated Budget
          </label>
          <select
            value={budgetRange}
            onChange={(e) => setBudgetRange(e.target.value)}
            className="w-full rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] px-4 py-2.5 text-sm text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
          >
            <option>$5k - $10k</option>
            <option>$10k - $25k</option>
            <option>$25k - $50k</option>
            <option>$50k+</option>
          </select>
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold text-[#6e6e77]">
          Campaign Brief &amp; Timeline *
        </label>
        <textarea
          required
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell Kombo's management about deliverables, match dates, or tour locations..."
          className="w-full rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] px-4 py-3 text-sm text-[#0d0d0f] placeholder:text-[#6e6e77]/70 focus:border-[#7c3aed] focus:bg-white focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex items-center gap-2 rounded-lg bg-[#7c3aed] px-6 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#6d28d9] disabled:opacity-60"
      >
        <Send className="h-3.5 w-3.5" />
        {submitting ? "Sending Brief..." : "Submit Booking Inquiry"}
      </button>
    </form>
  );
}
