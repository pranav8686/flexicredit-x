"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Award,
  BookOpen,
  Calculator,
  CheckCircle2,
  Compass,
  Landmark,
  Search,
} from "lucide-react";
import type { CalculatorKind, IndiaTaxRegime, SupportedIndiaTaxFY } from "@flexicredit/shared-types";
import {
  calcBreakEvenUnits,
  calcBusinessProfit,
  calcCompoundInterest,
  calcEmergencyFundTarget,
  calcEmiSummary,
  calcHypotheticalAffordability,
  calcIncomeVariabilityFromSeries,
  calcInflationFutureCost,
  calcSavingsGoalTimeline,
  calcSimpleInterest,
  compareDebtRepaymentStrategies,
  estimateIndiaTax,
  FLEXI_LEARN_LESSONS,
} from "@flexicredit/financial-engine";
import { formatINR, rupeesToPaise } from "@flexicredit/utilities";
import { useFlexiStore } from "@/context/FlexiStoreContext";
import { AppShell } from "@/components/AppShell";

const DIRECTORY_ITEMS = [
  { name: "Signature Wallet & Pulse", cat: "Home", href: "/dashboard", desc: "Balance card, daily/weekly/monthly Pulse briefing, Flexi Studio layout." },
  { name: "Flexi Business & Invoices", cat: "Activity", href: "/activity?tab=business", desc: "Separated P&L, fuel & gear costs, synthetic receivables." },
  { name: "Flexi Subscriptions", cat: "Activity", href: "/activity?tab=subscriptions", desc: "Recurring patterns, annualized totals, duplicate checks." },
  { name: "Flexi Lens Import", cat: "Activity", href: "/activity?tab=lens", desc: "CSV, JSON, receipt image & PDF cataloging with duplicate flags." },
  { name: "Affordability & Optimizer", cat: "Plan", href: "/plan", desc: "Conservative ceiling, timeline liquidity, payout-aligned plans." },
  { name: "FlexiTwin Pro & Life Events", cat: "Plan", href: "/plan?tab=twin", desc: "Branching scenario timeline, undo/redo, vehicle/business shifts." },
  { name: "Flexi Compare & Recovery", cat: "Plan", href: "/plan?tab=compare", desc: "Universal option comparison and disruption recovery runway." },
  { name: "Flexi Travel Planner", cat: "Plan", href: "/plan?tab=travel", desc: "Trip target with buffer reserve and virtual goal link." },
  { name: "Flexi Radar, Wrapped & Vault", cat: "Insights", href: "/insights", desc: "Early warnings, storytelling summaries, and synthetic document center." },
  { name: "Flexi Passport PDF", cat: "Insights", href: "/reports", desc: "Exportable assessment profile with version ID and assumptions." },
  { name: "Flexi AI & Voice", cat: "Intelligence", href: "/copilot", desc: "EN / HI / MR conversational and spoken financial guide." },
  { name: "Signature Themes & Family", cat: "Profile", href: "/profile", desc: "5 color themes, dark mode, shared workspaces, and security center." },
];

const CALCULATORS: Array<{ id: CalculatorKind; label: string }> = [
  { id: "emi", label: "EMI Calculator" },
  { id: "simple_interest", label: "Simple Interest" },
  { id: "compound_interest", label: "Compound Interest" },
  { id: "affordability", label: "Loan Affordability" },
  { id: "savings_goal", label: "Savings Goal" },
  { id: "emergency_fund", label: "Emergency Fund" },
  { id: "inflation", label: "Inflation Impact" },
  { id: "business_profit", label: "Business Profit" },
  { id: "income_variability", label: "Income Variability (CV)" },
  { id: "break_even", label: "Break-Even Units" },
  { id: "debt_comparison", label: "Snowball vs Avalanche" },
];

export default function ExplorePage() {
  const { extras, language, completeLearnLesson } = useFlexiStore();
  const [tab, setTab] = useState<"directory" | "calculator" | "tax" | "learn">("directory");
  const [dirSearch, setDirSearch] = useState("");

  // Calculator state
  const [calcKind, setCalcKind] = useState<CalculatorKind>("emi");
  const [cVal1, setCVal1] = useState(50000);
  const [cVal2, setCVal2] = useState(14);
  const [cVal3, setCVal3] = useState(12);
  const [cSeries, setCSeries] = useState("18000, 12500, 22000, 9500, 16000");

  // Tax Estimator state
  const [taxFy, setTaxFy] = useState<SupportedIndiaTaxFY>("FY_2025_26");
  const [taxRegime, setTaxRegime] = useState<IndiaTaxRegime>("new");
  const [taxGrossRupees, setTaxGrossRupees] = useState(1400000);
  const [taxBizCostRupees, setTaxBizCostRupees] = useState(120000);
  const [taxSalariedStd, setTaxSalariedStd] = useState(false);
  const [tax80CRupees, setTax80CRupees] = useState(150000);

  // Learn state
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});

  useEffect(() => {
    if (typeof window === "undefined") return;
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t === "calculator" || t === "tax" || t === "learn") setTab(t);
  }, []);

  const taxResult = estimateIndiaTax({
    financialYear: taxFy,
    regime: taxRegime,
    grossAnnualIncomePaise: rupeesToPaise(taxGrossRupees),
    allowableBusinessExpensesPaise: rupeesToPaise(taxBizCostRupees),
    isSalariedForStandardDeduction: taxSalariedStd,
    section80CPaise: rupeesToPaise(tax80CRupees),
    section80DPaise: 0,
  });

  const renderCalculatorOutput = () => {
    if (calcKind === "emi") {
      const r = calcEmiSummary({ principalPaise: rupeesToPaise(cVal1), annualInterestBps: cVal2 * 100, durationMonths: Math.max(1, cVal3) });
      return `Monthly EMI: ${formatINR(r.installmentPaise)} · Total Interest: ${formatINR(r.totalInterestPaise)} · Total Paid: ${formatINR(r.totalRepaymentPaise)}`;
    }
    if (calcKind === "simple_interest") {
      const r = calcSimpleInterest({ principalPaise: rupeesToPaise(cVal1), annualInterestBps: cVal2 * 100, years: Math.max(1, cVal3) });
      return `Interest: ${formatINR(r.interestPaise)} · Maturity Amount: ${formatINR(r.maturityAmountPaise)}`;
    }
    if (calcKind === "compound_interest") {
      const r = calcCompoundInterest({ principalPaise: rupeesToPaise(cVal1), annualInterestBps: cVal2 * 100, years: Math.max(1, cVal3), compoundsPerYear: 12 });
      return `Compounded Interest (Monthly): ${formatINR(r.interestPaise)} · Maturity Value: ${formatINR(r.maturityAmountPaise)}`;
    }
    if (calcKind === "affordability") {
      const r = calcHypotheticalAffordability({
        conservativeMonthlyIncomePaise: rupeesToPaise(cVal1),
        essentialMonthlyExpensesPaise: rupeesToPaise(Math.round(cVal1 * 0.55)),
        existingObligationsPaise: rupeesToPaise(Math.round(cVal2 * 100)),
        safetyFactorPct: 75,
        annualInterestBps: 1400,
        durationMonths: Math.max(1, cVal3),
      });
      return `Safe Installment Ceiling: ${formatINR(r.maxSafeInstallmentPaise)}/mo · Indicative Principal (${cVal3}m @14%): ${formatINR(r.affordablePrincipalPaise)}`;
    }
    if (calcKind === "savings_goal") {
      const r = calcSavingsGoalTimeline({ targetPaise: rupeesToPaise(cVal1), currentSavedPaise: rupeesToPaise(Math.round(cVal1 * 0.2)), monthlyContributionPaise: rupeesToPaise(Math.max(100, cVal3 * 200)), annualYieldBps: cVal2 * 100 });
      return `Remaining Target: ${formatINR(r.remainingPaise)} · Est. Months: ${r.monthsToGoal ?? "> 600"} · Est. Yield: ${formatINR(r.projectedInterestEarnedPaise)}`;
    }
    if (calcKind === "emergency_fund") {
      const r = calcEmergencyFundTarget({ monthlyEssentialExpensesPaise: rupeesToPaise(cVal1), targetMonths: Math.max(1, cVal3), currentReservePaise: rupeesToPaise(cVal2 * 1000) });
      return `Recommended Target (${cVal3}m essentials): ${formatINR(r.recommendedTargetPaise)} · Shortfall: ${formatINR(r.shortfallPaise)} · Coverage: ${r.currentCoverageMonths}m`;
    }
    if (calcKind === "inflation") {
      const r = calcInflationFutureCost({ presentCostPaise: rupeesToPaise(cVal1), annualInflationBps: cVal2 * 100, years: Math.max(1, cVal3) });
      return `Future Equivalent Cost (${cVal3} yrs @${cVal2}%): ${formatINR(r.futureCostPaise)} · Added Cost: ${formatINR(r.purchasingPowerLossPaise)}`;
    }
    if (calcKind === "business_profit") {
      const r = calcBusinessProfit({ revenuePaise: rupeesToPaise(cVal1), fixedCostsPaise: rupeesToPaise(cVal2 * 500), variableCostsPaise: rupeesToPaise(cVal3 * 500) });
      return `Total Operating Cost: ${formatINR(r.totalCostPaise)} · Net Operating Profit: ${formatINR(r.netProfitPaise)} · Margin: ${r.marginPct}%`;
    }
    if (calcKind === "income_variability") {
      const nums = cSeries.split(",").map((x) => rupeesToPaise(Number(x.trim()) || 0)).filter((x) => x >= 0);
      const r = calcIncomeVariabilityFromSeries(nums);
      return `Mean Period Earnings: ${formatINR(r.meanPaise)} · Std Dev: ${formatINR(r.stdDevPaise)} · Coefficient of Variation: ${r.coefficientOfVariationPct}%`;
    }
    if (calcKind === "break_even") {
      const r = calcBreakEvenUnits({ fixedCostPaise: rupeesToPaise(cVal1), sellingPricePerUnitPaise: rupeesToPaise(Math.max(100, cVal2 * 50)), variableCostPerUnitPaise: rupeesToPaise(Math.max(50, cVal3 * 30)) });
      return r.breakEvenUnits === null ? "Selling price must exceed variable unit cost." : `Break-Even Volume: ${r.breakEvenUnits} units · Break-Even Revenue: ${formatINR(r.breakEvenRevenuePaise ?? 0)}`;
    }
    const debt = compareDebtRepaymentStrategies(
      [
        { id: "d1", label: "Higher-Rate Balance", balancePaise: rupeesToPaise(cVal1), annualInterestBps: 2200, minMonthlyPaymentPaise: rupeesToPaise(Math.max(500, Math.round(cVal1 * 0.05))) },
        { id: "d2", label: "Smaller Balance", balancePaise: rupeesToPaise(Math.round(cVal1 * 0.4)), annualInterestBps: 1200, minMonthlyPaymentPaise: rupeesToPaise(Math.max(400, Math.round(cVal1 * 0.03))) },
      ],
      rupeesToPaise(Math.max(500, cVal3 * 200)),
    );
    return `Avalanche Payoff: ${debt.avalanche.monthsToPayoff}m (${formatINR(debt.avalanche.totalInterestPaise)} int) vs Snowball: ${debt.snowball.monthsToPayoff}m (${formatINR(debt.snowball.totalInterestPaise)} int)`;
  };

  return (
    <AppShell title="Explore Directory">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-heading text-2xl font-bold text-forest">Explore Tools & Learning</h1>
            <p className="text-xs text-stone">Searchable feature directory, 11 tested financial calculators, India FY tax estimator, and multilingual Flexi Learn</p>
          </div>
          <div className="inline-flex flex-wrap rounded-xl border border-hairline bg-surface p-1 text-xs">
            {(
              [
                ["directory", Compass, "Directory"],
                ["calculator", Calculator, "Calculators (11)"],
                ["tax", Landmark, "Flexi Tax"],
                ["learn", BookOpen, "Flexi Learn"],
              ] as const
            ).map(([k, Icon, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 font-semibold ${
                  tab === k ? "bg-forest text-white" : "text-stone hover:text-forest"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{lbl}</span>
              </button>
            ))}
          </div>
        </div>

        {tab === "directory" && (
          <div className="space-y-4 text-xs">
            <div className="relative max-w-md">
              <Search className="h-4 w-4 text-stone absolute left-3 top-2.5" />
              <input
                value={dirSearch}
                onChange={(e) => setDirSearch(e.target.value)}
                placeholder="Filter modules, tools, or planning features..."
                className="w-full rounded-xl border border-hairline bg-surface pl-9 pr-3 py-2.5"
              />
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {DIRECTORY_ITEMS.filter((i) => {
                const q = dirSearch.trim().toLowerCase();
                return !q || i.name.toLowerCase().includes(q) || i.desc.toLowerCase().includes(q) || i.cat.toLowerCase().includes(q);
              }).map((item) => (
                <Link key={item.name} href={item.href} className="fc-card fc-pressable p-5 space-y-1.5 hover:border-jade">
                  <span className="inline-block rounded-full bg-sage-soft px-2.5 py-0.5 text-[10px] font-bold text-forest">{item.cat}</span>
                  <h2 className="text-sm font-bold text-forest">{item.name}</h2>
                  <p className="text-stone leading-relaxed">{item.desc}</p>
                </Link>
              ))}
            </div>
          </div>
        )}

        {tab === "calculator" && (
          <div className="fc-card p-6 space-y-5 text-xs">
            <h2 className="text-base font-bold text-forest flex items-center gap-2">
              <Calculator className="h-5 w-5 text-jade" />
              <span>Flexi Calculator Suite (11 Deterministic Calculators)</span>
            </h2>
            <div className="flex flex-wrap gap-2">
              {CALCULATORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCalcKind(c.id)}
                  className={`rounded-xl px-3 py-2 font-semibold border ${
                    calcKind === c.id ? "bg-forest text-white border-forest" : "bg-ivory text-forest border-hairline"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            {calcKind === "income_variability" ? (
              <div>
                <label className="block font-semibold text-forest mb-1">Comma-separated period earnings (₹)</label>
                <input value={cSeries} onChange={(e) => setCSeries(e.target.value)} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2 font-mono" />
              </div>
            ) : (
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-forest mb-1">Primary Amount (₹)</label>
                  <input type="number" min={100} step={1000} value={cVal1} onChange={(e) => setCVal1(Number(e.target.value))} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2 tabular-nums" />
                </div>
                <div>
                  <label className="block font-semibold text-forest mb-1">Rate / Parameter (% or unit)</label>
                  <input type="number" min={0} step={1} value={cVal2} onChange={(e) => setCVal2(Number(e.target.value))} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2 tabular-nums" />
                </div>
                <div>
                  <label className="block font-semibold text-forest mb-1">Duration / Horizon (Months or Years)</label>
                  <input type="number" min={1} value={cVal3} onChange={(e) => setCVal3(Number(e.target.value))} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2 tabular-nums" />
                </div>
              </div>
            )}

            <div className="rounded-2xl bg-forest p-5 text-white space-y-1">
              <div className="text-[11px] text-white/75 uppercase tracking-wider">Computed Result (Integer Paise Math)</div>
              <div className="font-heading text-base sm:text-lg font-bold tabular-nums">{renderCalculatorOutput()}</div>
            </div>
          </div>
        )}

        {tab === "tax" && (
          <div className="fc-card p-6 space-y-5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-forest flex items-center gap-2">
                  <Landmark className="h-5 w-5 text-jade" />
                  <span>Flexi Tax — Versioned India Income Tax Estimator</span>
                </h2>
                <p className="text-stone">{taxResult.ruleVersionLabel} · Educational illustration only, not tax advice or filing.</p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block font-semibold text-forest mb-1">Financial Year</label>
                <select value={taxFy} onChange={(e) => setTaxFy(e.target.value as SupportedIndiaTaxFY)} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2">
                  <option value="FY_2025_26">FY 2025-26 (AY 2026-27)</option>
                  <option value="FY_2024_25">FY 2024-25 (AY 2025-26)</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-forest mb-1">Regime</label>
                <select value={taxRegime} onChange={(e) => setTaxRegime(e.target.value as IndiaTaxRegime)} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2">
                  <option value="new">New Tax Regime</option>
                  <option value="old">Old Tax Regime</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-forest mb-1">Gross Annual Receipts (₹)</label>
                <input type="number" min={0} step={25000} value={taxGrossRupees} onChange={(e) => setTaxGrossRupees(Number(e.target.value))} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2 tabular-nums" />
              </div>
              <div>
                <label className="block font-semibold text-forest mb-1">Allowable Business Expenses (₹)</label>
                <input type="number" min={0} step={10000} value={taxBizCostRupees} onChange={(e) => setTaxBizCostRupees(Number(e.target.value))} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2 tabular-nums" />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2 text-forest font-semibold">
                <input type="checkbox" checked={taxSalariedStd} onChange={(e) => setTaxSalariedStd(e.target.checked)} />
                <span>Apply Salaried Standard Deduction ({taxRegime === "new" ? "₹75,000" : "₹50,000"})</span>
              </label>
              {taxRegime === "old" && (
                <div className="flex items-center gap-2">
                  <span className="text-stone">Sec 80C (max ₹1.5L):</span>
                  <input type="number" min={0} max={150000} value={tax80CRupees} onChange={(e) => setTax80CRupees(Number(e.target.value))} className="rounded-lg border border-hairline bg-ivory px-2.5 py-1 w-28" />
                </div>
              )}
            </div>

            <div className="grid sm:grid-cols-4 gap-3">
              <div className="fc-card-subtle p-3.5"><div className="text-stone">Net Taxable Income</div><div className="font-bold text-base text-forest tabular-nums">{formatINR(taxResult.netTaxableIncomePaise)}</div></div>
              <div className="fc-card-subtle p-3.5"><div className="text-stone">Slab Tax before Rebate</div><div className="font-bold text-base text-ink tabular-nums">{formatINR(taxResult.slabTaxPaise)}</div></div>
              <div className="fc-card-subtle p-3.5"><div className="text-stone">Sec 87A Rebate</div><div className="font-bold text-base text-[#1F6445] tabular-nums">-{formatINR(taxResult.section87ARebatePaise)}</div></div>
              <div className="fc-card-subtle p-3.5"><div className="text-stone">Est. Total Tax (incl. 4% Cess)</div><div className="font-bold text-base text-jade tabular-nums">{formatINR(taxResult.totalEstimatedTaxPaise)} ({taxResult.effectiveRatePct}%)</div></div>
            </div>

            <p className="text-[11px] text-stone">{taxResult.disclaimer}</p>
          </div>
        )}

        {tab === "learn" && (
          <div className="space-y-4 text-xs">
            <div className="fc-card p-4 flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-forest flex items-center gap-2">
                <Award className="h-4 w-4 text-jade" />
                <span>Completed Financial Literacy Modules: {extras.completedLearnIds.length} / {FLEXI_LEARN_LESSONS.length}</span>
              </span>
              <span className="text-stone">Educational badges only — borrowing risk is never rewarded.</span>
            </div>
            <div className="grid md:grid-cols-3 gap-4">
              {FLEXI_LEARN_LESSONS.map((lesson) => {
                const picked = selectedAnswers[lesson.id];
                const completed = extras.completedLearnIds.includes(lesson.id);
                return (
                  <div key={lesson.id} className="fc-card p-5 space-y-3 flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-sage-soft px-2.5 py-0.5 text-[10px] font-bold text-forest uppercase">{lesson.topic}</span>
                        {completed && (
                          <span className="inline-flex items-center gap-1 text-[#1F6445] font-bold">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>{lesson.badgeTitle}</span>
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-forest">{lesson.title[language]}</h3>
                      <p className="text-stone leading-relaxed">{lesson.summary[language]}</p>
                      <div className="fc-card-subtle p-3 text-ink">{lesson.example[language]}</div>
                    </div>

                    <div className="space-y-2 pt-3 border-t border-hairline">
                      <div className="font-semibold text-forest">{lesson.quizQuestion[language]}</div>
                      {lesson.quizOptions[language].map((opt, idx) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            setSelectedAnswers((prev) => ({ ...prev, [lesson.id]: idx }));
                            if (idx === lesson.correctIndex) completeLearnLesson(lesson.id);
                          }}
                          className={`w-full text-left rounded-xl px-3 py-2 border transition-colors ${
                            picked === idx
                              ? idx === lesson.correctIndex
                                ? "bg-[#E9F4EE] border-[#1F6445] text-[#1F6445] font-semibold"
                                : "bg-[#FCEBEB] border-[#9B3434] text-[#9B3434]"
                              : "bg-ivory border-hairline text-ink hover:border-jade"
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
