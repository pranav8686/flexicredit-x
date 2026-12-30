"use client";

import React, { useMemo, useState } from "react";
import { BarChart3, Lock, Scale, Settings } from "lucide-react";
import { generateSyntheticCohort } from "@flexicredit/dataset-factory";
import { runFairnessAudit } from "@flexicredit/fairness-engine";
import { computeAffordabilityAssessment, DEFAULT_POLICY_CONFIG } from "@flexicredit/financial-engine";
import { compareBaselineVsFlexiCredit } from "@flexicredit/simulation-engine";
import { mean } from "@flexicredit/utilities";
import { useFlexiStore } from "@/context/FlexiStoreContext";
import { AppShell } from "@/components/AppShell";

export default function AdminResearchPortalPage() {
  const { authMode, firebaseConfigured, whatsAppOtpEnabled, cloudUser, extras } = useFlexiStore();
  const [runResearch, setRunResearch] = useState(false);

  const research = useMemo(() => {
    if (!runResearch) return null;
    const bundles = generateSyntheticCohort(40, 202612, 12);
    const fairness = runFairnessAudit(bundles);
    const baseShortfalls: number[] = [];
    const flexiShortfalls: number[] = [];
    for (const b of bundles) {
      const a = computeAffordabilityAssessment(b);
      const cmp = compareBaselineVsFlexiCredit({
        ...b,
        assessment: a,
        mode: "recommended_amount",
        requestedPrincipalPaise: Math.max(1_500_000, a.hypotheticalAffordablePrincipalPaise),
      });
      baseShortfalls.push(cmp.baseline.simulation.shortfallDays);
      flexiShortfalls.push(cmp.flexicredit.simulation.shortfallDays);
    }
    return {
      fairness,
      baselineMeanShortfall: Number(mean(baseShortfalls).toFixed(2)),
      flexiMeanShortfall: Number(mean(flexiShortfalls).toFixed(2)),
    };
  }, [runResearch]);

  return (
    <AppShell title="Administration & Research">
      <div className="space-y-6">
        <div className="rounded-2xl border border-[#EED39B] bg-[#FDF4E2] p-4 flex items-start gap-3 text-xs text-[#8F5A00]">
          <Lock className="h-5 w-5 shrink-0" />
          <div>
            <strong>Protected Administration & Internal Research:</strong> Server-controlled custom claim (<code className="font-mono">role == &quot;admin&quot;</code>) governs policy writes, aggregate analytics, and feedback moderation. Individual user ledgers are never browsable here.
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6 text-xs">
          <div className="fc-card p-5 space-y-2.5">
            <h2 className="text-sm font-bold text-forest flex items-center gap-2">
              <Settings className="h-4 w-4 text-jade" />
              <span>System Health & Feature Flags</span>
            </h2>
            <div className="flex justify-between py-1 border-b border-hairline"><span>Firebase Configured</span><strong>{firebaseConfigured ? "Yes" : "No"}</strong></div>
            <div className="flex justify-between py-1 border-b border-hairline"><span>WhatsApp OTP Provider</span><strong>{whatsAppOtpEnabled ? "Enabled" : "Disabled (Safe)"}</strong></div>
            <div className="flex justify-between py-1 border-b border-hairline"><span>Auth Mode</span><strong className="font-mono">{authMode}</strong></div>
            <div className="flex justify-between py-1 border-b border-hairline"><span>Policy / Engine</span><strong className="font-mono">{DEFAULT_POLICY_CONFIG.policyVersion} · {DEFAULT_POLICY_CONFIG.engineVersion}</strong></div>
            <div className="flex justify-between py-1"><span>Current UID</span><strong className="font-mono">{cloudUser?.uid ?? "local"}</strong></div>
          </div>

          <div className="fc-card p-5 space-y-3">
            <h2 className="text-sm font-bold text-forest flex items-center gap-2">
              <Scale className="h-4 w-4 text-jade" />
              <span>Internal Fairness & Synthetic Benchmark Suite</span>
            </h2>
            <p className="text-stone">
              Execute synthetic cohort invariance and baseline benchmarks on demand (isolated from customer navigation).
            </p>
            <button
              type="button"
              onClick={() => setRunResearch(true)}
              className="rounded-xl bg-forest px-4 py-2 font-semibold text-white inline-flex items-center gap-1.5"
            >
              <BarChart3 className="h-4 w-4" />
              <span>{research ? "Research Cohort Loaded (40 profiles)" : "Run Internal Fairness & Benchmark Check"}</span>
            </button>

            {research && (
              <div className="fc-card-subtle p-3.5 space-y-1">
                <div>Invariance Pass Rate: <strong>{research.fairness.invariance.passRatePct}%</strong> ({research.fairness.invariance.invariancePassCount}/{research.fairness.invariance.totalComparisons})</div>
                <div>Synthetic Shortfall Mean: <strong>{research.flexiMeanShortfall}d</strong> vs Baseline <strong>{research.baselineMeanShortfall}d</strong></div>
              </div>
            )}
          </div>
        </div>

        <div className="fc-card p-5 space-y-2 text-xs">
          <h3 className="text-sm font-bold text-forest">User Feedback Queue ({extras.feedbackItems.length})</h3>
          {extras.feedbackItems.length === 0 ? (
            <p className="text-stone">No feedback submitted in this session.</p>
          ) : (
            extras.feedbackItems.map((f) => (
              <div key={f.id} className="fc-card-subtle p-3">
                <div className="font-bold text-forest">[{f.category}] {f.subject}</div>
                <p className="text-stone mt-1">{f.message}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </AppShell>
  );
}
