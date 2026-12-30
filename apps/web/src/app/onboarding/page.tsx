"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import type { IncomeFrequency, SupportedLanguage, WorkerCategory } from "@flexicredit/shared-types";
import { CURATED_DEMO_SPECS } from "@flexicredit/dataset-factory";
import { SUPPORTED_LANGUAGES } from "@flexicredit/localization";
import { containsSensitiveCredentialPattern } from "@flexicredit/validation";
import { rupeesToPaise } from "@flexicredit/utilities";
import { useFlexiStore } from "@/context/FlexiStoreContext";
import { FlexiLogo } from "@/components/FlexiLogo";
import { IncomeSmoothingDiagram } from "@/components/IncomeSmoothingDiagram";

const EARNING_PROFILES: Array<{ value: WorkerCategory; label: string }> = [
  { value: "independent_professional", label: "Salaried (variable bonus/overtime)" },
  { value: "delivery_partner", label: "Delivery partner" },
  { value: "ride_sharing_driver", label: "Driver" },
  { value: "freelancer", label: "Freelancer" },
  { value: "daily_wage_worker", label: "Daily-wage worker" },
  { value: "small_business_owner", label: "Small business owner" },
  { value: "self_employed_worker", label: "Self-employed" },
  { value: "seasonal_worker", label: "Seasonal worker" },
];

export default function OnboardingPage() {
  const router = useRouter();
  const { state, loadSampleProfile, startBlankSyntheticWorkspace, updateProfile, setLanguage } = useFlexiStore();

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5 | 6>(1);
  const [displayName, setDisplayName] = useState(state.profile.displayName || "FlexiCredit Member");
  const [workerCategory, setWorkerCategory] = useState<WorkerCategory>(state.profile.workerCategory);
  const [incomeFrequency, setIncomeFrequency] = useState<IncomeFrequency>(state.profile.incomeFrequency);
  const [selectedGoals, setSelectedGoals] = useState<string[]>(["Emergency reserve"]);
  const [workspaceChoice, setWorkspaceChoice] = useState<"blank" | "sample">("sample");
  const [selectedSampleId, setSelectedSampleId] = useState(CURATED_DEMO_SPECS[0]!.id);
  const [liquidRupees, setLiquidRupees] = useState(5000);
  const [error, setError] = useState<string | null>(null);

  const toggleGoal = (goal: string) =>
    setSelectedGoals((prev) => (prev.includes(goal) ? prev.filter((g) => g !== goal) : [...prev, goal]));

  async function finishSetup() {
    if (containsSensitiveCredentialPattern(displayName)) {
      setError("Please avoid entering Aadhaar, PAN, or banking IDs.");
      return;
    }
    if (workspaceChoice === "sample") {
      await loadSampleProfile(selectedSampleId);
    } else {
      await startBlankSyntheticWorkspace(displayName);
      await updateProfile({
        workerCategory,
        incomeFrequency,
        currentLiquidBalancePaise: rupeesToPaise(liquidRupees),
        onboardingCompleted: true,
      });
    }
    setStep(6);
  }

  return (
    <div className="min-h-screen bg-ivory flex flex-col justify-between p-4 sm:p-8">
      <header className="max-w-[760px] w-full mx-auto flex items-center justify-between">
        <FlexiLogo />
        <Link href="/dashboard" className="text-xs font-semibold text-stone hover:text-forest">
          Skip setup →
        </Link>
      </header>

      <main className="max-w-[640px] w-full mx-auto my-8 fc-card p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-jade">Step {step} of 6</span>
          <div className="flex gap-1.5">
            {[1, 2, 3, 4, 5, 6].map((s) => (
              <span key={s} className={`h-1.5 w-7 rounded-full ${s <= step ? "bg-forest" : "bg-hairline"}`} />
            ))}
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-[#FCECEC] border border-[#ECC0C0] p-3 text-xs text-[#9E3535]">{error}</div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <h1 className="font-heading text-2xl font-bold text-forest">Welcome to FlexiCredit</h1>
            <p className="text-sm text-stone leading-relaxed">
              Let&apos;s tailor your workspace in under a minute. Everything stays private to your account and uses synthetic simulations for planning.
            </p>
            <IncomeSmoothingDiagram compact />
            <div>
              <label className="block text-xs font-semibold text-forest mb-1.5">What should we call you?</label>
              <input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-xl border border-hairline bg-ivory px-3.5 py-2.5 text-sm"
              />
            </div>
            <button type="button" onClick={() => setStep(2)} className="w-full min-touch rounded-xl bg-forest text-white text-sm font-semibold">
              Continue
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h1 className="font-heading text-2xl font-bold text-forest">Choose your preferred language</h1>
            <div className="grid gap-3">
              {SUPPORTED_LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => setLanguage(l.code as SupportedLanguage)}
                  className={`rounded-xl border p-4 text-left font-semibold text-sm flex items-center justify-between ${
                    state.profile.preferredLanguage === l.code ? "border-forest bg-sage-soft text-forest" : "border-hairline bg-white"
                  }`}
                >
                  <span>{l.nativeLabel} ({l.label})</span>
                  {state.profile.preferredLanguage === l.code && <CheckCircle2 className="h-4 w-4 text-forest" />}
                </button>
              ))}
            </div>
            <div className="flex justify-between pt-2">
              <button type="button" onClick={() => setStep(1)} className="text-xs font-semibold text-stone">Back</button>
              <button type="button" onClick={() => setStep(3)} className="rounded-xl bg-forest px-5 py-2.5 text-xs font-semibold text-white">Continue</button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h1 className="font-heading text-2xl font-bold text-forest">Select your earning pattern</h1>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {EARNING_PROFILES.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => setWorkerCategory(p.value)}
                  className={`rounded-xl border p-3 text-left text-xs font-semibold ${
                    workerCategory === p.value ? "border-forest bg-sage-soft text-forest" : "border-hairline bg-white"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div>
              <label className="block text-xs font-semibold text-forest mb-1.5">Typical payout frequency</label>
              <select
                value={incomeFrequency}
                onChange={(e) => setIncomeFrequency(e.target.value as IncomeFrequency)}
                className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2.5 text-sm"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="biweekly">Every 2 weeks</option>
                <option value="monthly">Monthly</option>
                <option value="irregular">Irregular / project-based</option>
              </select>
            </div>
            <div className="flex justify-between pt-2">
              <button type="button" onClick={() => setStep(2)} className="text-xs font-semibold text-stone">Back</button>
              <button type="button" onClick={() => setStep(4)} className="rounded-xl bg-forest px-5 py-2.5 text-xs font-semibold text-white">Continue</button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h1 className="font-heading text-2xl font-bold text-forest">Select your financial priorities</h1>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {[
                "Emergency reserve",
                "Plan irregular income",
                "Flexible monthly budget",
                "Evaluate safe repayment",
                "Vehicle or equipment goal",
                "Reduce cash-flow stress",
              ].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => toggleGoal(g)}
                  className={`rounded-xl border p-3 text-left text-xs font-semibold ${
                    selectedGoals.includes(g) ? "border-forest bg-sage-soft text-forest" : "border-hairline bg-white"
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
            <div className="flex justify-between pt-2">
              <button type="button" onClick={() => setStep(3)} className="text-xs font-semibold text-stone">Back</button>
              <button type="button" onClick={() => setStep(5)} className="rounded-xl bg-forest px-5 py-2.5 text-xs font-semibold text-white">Continue</button>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <h1 className="font-heading text-2xl font-bold text-forest">Set up your workspace</h1>
            <p className="text-xs text-stone">
              Choose whether to start clean with your own entries or explore using an explicitly labelled sample profile.
            </p>
            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <button
                type="button"
                onClick={() => setWorkspaceChoice("blank")}
                className={`rounded-xl border p-4 text-left space-y-1 ${
                  workspaceChoice === "blank" ? "border-forest bg-sage-soft" : "border-hairline bg-white"
                }`}
              >
                <div className="font-bold text-forest">Start with clean ledger</div>
                <div className="text-stone">Zero pre-populated fictional transactions.</div>
              </button>
              <button
                type="button"
                onClick={() => setWorkspaceChoice("sample")}
                className={`rounded-xl border p-4 text-left space-y-1 ${
                  workspaceChoice === "sample" ? "border-forest bg-sage-soft" : "border-hairline bg-white"
                }`}
              >
                <div className="font-bold text-forest flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-sand" />
                  <span>Explore Sample Profile</span>
                </div>
                <div className="text-stone">Explicitly labelled 12-month synthetic dataset.</div>
              </button>
            </div>

            {workspaceChoice === "sample" ? (
              <select
                value={selectedSampleId}
                onChange={(e) => setSelectedSampleId(e.target.value)}
                className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2.5 text-sm"
              >
                {CURATED_DEMO_SPECS.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-forest mb-1">Starting Synthetic Cash Balance (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={liquidRupees}
                  onChange={(e) => setLiquidRupees(Number(e.target.value))}
                  className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2.5 text-sm tabular-nums"
                />
              </div>
            )}

            <div className="flex justify-between pt-2">
              <button type="button" onClick={() => setStep(4)} className="text-xs font-semibold text-stone">Back</button>
              <button type="button" onClick={() => void finishSetup()} className="rounded-xl bg-forest px-5 py-2.5 text-xs font-semibold text-white">
                Create workspace
              </button>
            </div>
          </div>
        )}

        {step === 6 && (
          <div className="text-center space-y-4 py-4">
            <CheckCircle2 className="h-10 w-10 text-[#1B5E42] mx-auto" />
            <h1 className="font-heading text-2xl font-bold text-forest">Your financial home is ready</h1>
            <p className="text-xs text-stone">
              Everything updates in real time across your signed-in web and mobile sessions.
            </p>
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="inline-flex items-center gap-2 rounded-xl bg-forest px-6 py-3 text-sm font-semibold text-white hover:bg-forest-hover"
            >
              <span>Open Home</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </main>

      <div />
    </div>
  );
}
