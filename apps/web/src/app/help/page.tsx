"use client";

import React, { useMemo, useState } from "react";
import { HelpCircle, MessageSquarePlus, Search } from "lucide-react";
import type { UserFeedbackItem } from "@flexicredit/shared-types";
import { useFlexiStore } from "@/context/FlexiStoreContext";
import { AppShell } from "@/components/AppShell";

const HELP_ARTICLES = [
  { cat: "Getting started", title: "How FlexiCredit models irregular income", body: "FlexiCredit separates work expenses like fuel from usable income and evaluates conservative earning bands rather than relying solely on monthly averages." },
  { cat: "Sign-in and account recovery", title: "Linking Google, mobile number, and email", body: "Open Profile → Security & Linking to attach multiple sign-in methods onto one Firebase UID so your workspace stays unified across devices." },
  { cat: "Understanding income volatility", title: "What CV% and HHI concentration mean", body: "Coefficient of variation (CV%) measures earnings swings including zero-earning days. HHI measures reliance on a single platform or client." },
  { cat: "Adding income and expenses", title: "Recording payouts and avoiding double counting", body: "Mark self-transfers or reimbursements so they are excluded from usable income, and tag fuel or business expenses separately." },
  { cat: "Financial planning", title: "Using FlexiTwin without changing saved records", body: "Digital Twin simulations run purely in-memory on cloned projections so your saved transaction ledger stays untouched." },
  { cat: "Savings goals", title: "Virtual savings spaces & emergency buffers", body: "Savings spaces help track progress toward a 14-day essential cushion or equipment goal. They are planning tools, not bank accounts." },
  { cat: "Affordability assessments", title: "Why positive monthly surplus isn't always enough", body: "A repayment due right before a weekly payout can cause an intra-month shortfall. Timeline checks verify daily cash availability." },
  { cat: "Privacy and security", title: "What synthetic data rules protect you", body: "FlexiCredit blocks real Aadhaar, PAN, and UPI PIN patterns and scopes all cloud records strictly to your authenticated UID." },
  { cat: "Managing notifications", title: "Understanding repayment timing alerts", body: "Alerts highlight tight cash buffers or upcoming payment mismatches neutrally so you can explore adjusted dates." },
  { cat: "Troubleshooting synchronization", title: "Connected, Synchronizing, and Offline states", body: "If offline, edits queue locally and replay automatically when connectivity returns." },
];

export default function HelpCenterPage() {
  const { submitFeedback, extras } = useFlexiStore();
  const [query, setQuery] = useState("");
  const [fbCat, setFbCat] = useState<UserFeedbackItem["category"]>("suggestion");
  const [fbSubject, setFbSubject] = useState("");
  const [fbMessage, setFbMessage] = useState("");
  const [sent, setSent] = useState(false);

  const filtered = useMemo(
    () =>
      HELP_ARTICLES.filter(
        (a) =>
          a.title.toLowerCase().includes(query.toLowerCase()) ||
          a.cat.toLowerCase().includes(query.toLowerCase()) ||
          a.body.toLowerCase().includes(query.toLowerCase()),
      ),
    [query],
  );

  async function handleFeedback(e: React.FormEvent) {
    e.preventDefault();
    await submitFeedback({ category: fbCat, subject: fbSubject, message: fbMessage });
    setFbSubject("");
    setFbMessage("");
    setSent(true);
  }

  return (
    <AppShell title="Help & Support">
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-4">
          <div className="fc-card p-5 space-y-3">
            <h1 className="font-heading text-xl font-bold text-forest flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-jade" />
              <span>Help Center</span>
            </h1>
            <div className="relative">
              <Search className="h-4 w-4 text-stone absolute left-3 top-2.5" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search help articles (e.g. volatility, OTP, sync, budgets)..."
                className="w-full rounded-xl border border-hairline bg-ivory pl-9 pr-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="space-y-3">
            {filtered.map((a) => (
              <details key={a.title} className="fc-card p-4">
                <summary className="cursor-pointer font-bold text-sm text-forest">
                  <span className="text-[11px] font-semibold text-jade block">{a.cat}</span>
                  {a.title}
                </summary>
                <p className="text-xs text-stone mt-2 leading-relaxed">{a.body}</p>
              </details>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 fc-card p-6 space-y-4 h-fit">
          <h2 className="text-base font-bold text-forest flex items-center gap-2">
            <MessageSquarePlus className="h-4 w-4 text-jade" />
            <span>Send Product Feedback</span>
          </h2>
          <p className="text-xs text-stone">
            Report a calculation question, sync issue, or suggestion. Note: live human support is not staffed in this preview environment.
          </p>

          {sent && (
            <div className="rounded-xl bg-[#E9F5EE] border border-[#B7DFC7] p-3 text-xs text-[#1B5E42]">
              Thank you — your feedback has been saved for product review.
            </div>
          )}

          <form onSubmit={handleFeedback} className="space-y-3 text-xs">
            <select value={fbCat} onChange={(e) => setFbCat(e.target.value as UserFeedbackItem["category"])} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2">
              <option value="suggestion">Feature suggestion</option>
              <option value="bug">Bug report</option>
              <option value="usability">Usability issue</option>
              <option value="calculation_question">Calculation explanation question</option>
              <option value="sync_issue">Synchronization issue</option>
            </select>
            <input required value={fbSubject} onChange={(e) => setFbSubject(e.target.value)} placeholder="Subject" className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2" />
            <textarea required rows={4} value={fbMessage} onChange={(e) => setFbMessage(e.target.value)} placeholder="Describe what happened..." className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2" />
            <button type="submit" className="w-full min-touch rounded-xl bg-forest text-white font-semibold hover:bg-forest-hover">
              Submit feedback
            </button>
          </form>

          {extras.feedbackItems.length > 0 && (
            <div className="pt-3 border-t border-hairline text-[11px] text-stone">
              Submitted notes in this session: {extras.feedbackItems.length}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
