"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Compass,
  GitCompare,
  HeartPulse,
  LifeBuoy,
  PiggyBank,
  Plane,
  Redo2,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Target,
  Undo2,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { LifeEventType, RepaymentFrequency } from "@flexicredit/shared-types";
import {
  calcEmiSummary,
  calculateTravelPlan,
  computeFlexiSplit,
  evaluateIncomeOpportunity,
  planFinancialRecovery,
  planLifeEventScenario,
} from "@flexicredit/financial-engine";
import { buildGoalToCreditPlan, optimizeRepaymentSchedules } from "@flexicredit/optimization-engine";
import {
  compareBaselineVsFlexiCredit,
  DEFAULT_TWIN_LEVERS,
  runThreeScenarioSuite,
  simulateDigitalTwin,
  type DigitalTwinLevers,
} from "@flexicredit/simulation-engine";
import { formatINR, rupeesToPaise } from "@flexicredit/utilities";
import { useFlexiStore } from "@/context/FlexiStoreContext";
import { AppShell } from "@/components/AppShell";
import { StressStatusBadge } from "@/components/StatusBadge";

type PlanTab = "affordability" | "twin" | "budgets" | "compare" | "life" | "recovery" | "travel";

export default function PlanPage() {
  const {
    state,
    extras,
    assessment,
    budgetProgress,
    resolvedPalette,
    createBudget,
    deleteBudget,
    applyAdaptiveSuggestedBudgets,
    createSavingsGoal,
    contributeSavingsGoal,
    saveFinancialPlan,
    saveTwinScenario,
  } = useFlexiStore();

  const [tab, setTab] = useState<PlanTab>("affordability");

  // FlexiTwin Pro undo/redo stacks & multi-scenario levers
  const [levers, setLevers] = useState<DigitalTwinLevers>(DEFAULT_TWIN_LEVERS);
  const [twinPast, setTwinPast] = useState<DigitalTwinLevers[]>([]);
  const [twinFuture, setTwinFuture] = useState<DigitalTwinLevers[]>([]);
  const [twinName, setTwinName] = useState("Monsoon Slowdown Scenario");

  // Flexi Compare state
  const [compareLoanA, setCompareLoanA] = useState(20000);
  const [compareLoanB, setCompareLoanB] = useState(35000);
  const [compareMonthsA, setCompareMonthsA] = useState(12);
  const [compareMonthsB, setCompareMonthsB] = useState(18);

  // Flexi Life & Opportunities state
  const [lifeType, setLifeType] = useState<LifeEventType>("vehicle_purchase");
  const [lifeTitle, setLifeTitle] = useState("Scooter / Work Vehicle Upgrade");
  const [lifeCostRupees, setLifeCostRupees] = useState(80000);
  const [lifeHorizonMonths, setLifeHorizonMonths] = useState(24);
  const [lifeCreditPct, setLifeCreditPct] = useState(70);
  const [oppExtraRevRupees, setOppExtraRevRupees] = useState(5500);
  const [oppExtraCostRupees, setOppExtraCostRupees] = useState(1400);
  const [oppUpfrontRupees, setOppUpfrontRupees] = useState(8000);

  // Flexi Recovery state
  const [recWeeksLost, setRecWeeksLost] = useState(2);
  const [recShockRupees, setRecShockRupees] = useState(6000);
  const [recDelayDays, setRecDelayDays] = useState(7);
  const [recEssentialCutPct, setRecEssentialCutPct] = useState(10);

  // Flexi Travel state
  const [tripLabel, setTripLabel] = useState("Family Village Trip");
  const [tripMonths, setTripMonths] = useState(5);
  const [tripTicketRupees, setTripTicketRupees] = useState(4000);
  const [tripStayRupees, setTripStayRupees] = useState(5000);
  const [tripFoodActRupees, setTripFoodActRupees] = useState(4500);
  const [tripBufferPct, setTripBufferPct] = useState(15);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const t = new URLSearchParams(window.location.search).get("tab");
    if (
      t === "twin" ||
      t === "budgets" ||
      t === "compare" ||
      t === "life" ||
      t === "recovery" ||
      t === "travel"
    ) {
      setTab(t);
    }
  }, []);

  const updateTwinLevers = (updater: (prev: DigitalTwinLevers) => DigitalTwinLevers) => {
    setLevers((prev) => {
      const next = updater(prev);
      setTwinPast((p) => [...p.slice(-14), prev]);
      setTwinFuture([]);
      return next;
    });
  };

  // Guided Affordability & Repayment state
  const [planStep, setPlanStep] = useState<1 | 2 | 3>(1);
  const [purposeLabel, setPurposeLabel] = useState("Work vehicle / equipment");
  const [principalRupees, setPrincipalRupees] = useState(25000);
  const [durationMonths, setDurationMonths] = useState(12);
  const [interestPct, setInterestPct] = useState(14);
  const [frequency, setFrequency] = useState<RepaymentFrequency>("fortnightly");
  const [showBaselinePanel, setShowBaselinePanel] = useState(false);

  // Budgets & Goals state
  const [newBudgetTitle, setNewBudgetTitle] = useState("Weekly Fuel Cap");
  const [newBudgetRupees, setNewBudgetRupees] = useState(1200);
  const [newBudgetPeriod, setNewBudgetPeriod] = useState<"weekly" | "monthly">("weekly");
  const [newGoalTitle, setNewGoalTitle] = useState("Vehicle Maintenance Fund");
  const [newGoalTargetRupees, setNewGoalTargetRupees] = useState(15000);
  const [splitPayoutRupees, setSplitPayoutRupees] = useState(5000);
  const [splitPct, setSplitPct] = useState({
    essentials: 45,
    obligations: 15,
    emergency_savings: 15,
    repayment_reserve: 15,
    goals: 5,
    discretionary: 5,
  });

  const suite = useMemo(
    () =>
      runThreeScenarioSuite(state.profile, state.incomes, state.expenses, state.obligations, {
        proposedLoanPrincipalPaise: principalRupees * 100,
        annualInterestBps: Math.round(interestPct * 100),
        durationMonths,
        installmentFrequency: frequency,
        repaymentDayOffset: frequency === "weekly" ? 1 : 5,
        minimumLiquidityBufferPaise: assessment.requiredEmergencyBufferPaise,
        horizonDays: 90,
      }),
    [state, principalRupees, interestPct, durationMonths, frequency, assessment.requiredEmergencyBufferPaise],
  );

  const optimizer = useMemo(
    () =>
      optimizeRepaymentSchedules(state.profile, state.incomes, state.expenses, state.obligations, assessment, {
        requestedPrincipalPaise: principalRupees * 100,
        annualInterestBps: Math.round(interestPct * 100),
      }),
    [state, assessment, principalRupees, interestPct],
  );

  const baselineCmp = useMemo(
    () =>
      compareBaselineVsFlexiCredit({
        profile: state.profile,
        incomes: state.incomes,
        expenses: state.expenses,
        obligations: state.obligations,
        assessment,
        mode: "same_requested_loan",
        requestedPrincipalPaise: principalRupees * 100,
        annualInterestBps: Math.round(interestPct * 100),
        durationMonths,
        flexiFrequency: frequency,
      }),
    [state, assessment, principalRupees, interestPct, durationMonths, frequency],
  );

  const twin = useMemo(
    () => simulateDigitalTwin(state.profile, state.incomes, state.expenses, state.obligations, levers),
    [state, levers],
  );

  const goalPlan = useMemo(
    () => buildGoalToCreditPlan(assessment, newGoalTitle, rupeesToPaise(newGoalTargetRupees), 0),
    [assessment, newGoalTitle, newGoalTargetRupees],
  );

  const split = useMemo(() => computeFlexiSplit(rupeesToPaise(splitPayoutRupees), splitPct), [splitPayoutRupees, splitPct]);

  const twinChart = useMemo(
    () =>
      twin.baselineTimeline.timeline
        .filter((_, idx) => idx % 3 === 0)
        .map((p, idx) => ({
          day: `D${p.dayIndex + 1}`,
          current: Math.round(p.closingBalancePaise / 100),
          modified: Math.round((twin.twinTimeline.timeline[idx * 3]?.closingBalancePaise ?? 0) / 100),
        })),
    [twin],
  );

  return (
    <AppShell
      title="Plan"
      contextualAction={{ label: "Ask Flexi AI", href: "/copilot" }}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-heading text-2xl font-bold text-forest">Financial Planning Center</h1>
            <p className="text-xs text-stone">
              Simulated affordability, scenario planning, budgets, and savings spaces — zero impact on saved records
            </p>
          </div>
          <div className="inline-flex flex-wrap gap-1.5 rounded-xl border border-hairline bg-surface p-1.5 text-xs">
            {(
              [
                ["affordability", "Affordability"],
                ["twin", "Twin Pro"],
                ["compare", "Compare"],
                ["budgets", "Autopilot & Goals"],
                ["life", "Life & Opportunities"],
                ["recovery", "Recovery"],
                ["travel", "Travel"],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`rounded-lg px-3 py-2 min-h-[38px] font-semibold transition-colors ${
                  tab === k ? "bg-forest text-white" : "text-stone hover:text-forest"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {/* TAB 1: AFFORDABILITY & REPAYMENT */}
        {tab === "affordability" && (
          <div className="space-y-6">
            <div className="fc-card p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-4">
                <div className="flex items-center gap-2 text-sm font-bold text-forest">
                  <ShieldCheck className="h-5 w-5 text-jade" />
                  <span>Guided Affordability Assessment (Step {planStep} of 3)</span>
                </div>
                <div className="flex gap-1.5 text-xs">
                  {([1, 2, 3] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setPlanStep(s)}
                      className={`rounded-lg px-3 py-1 font-semibold ${
                        planStep === s ? "bg-forest text-white" : "bg-ivory text-stone"
                      }`}
                    >
                      {s === 1 ? "1. Requirement" : s === 2 ? "2. Assessment & Scenarios" : "3. Alternative Plans"}
                    </button>
                  ))}
                </div>
              </div>

              {planStep === 1 && (
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                  <div>
                    <label className="block font-semibold text-forest mb-1">Planning Requirement</label>
                    <input value={purposeLabel} onChange={(e) => setPurposeLabel(e.target.value)} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2.5" />
                  </div>
                  <div>
                    <label className="block font-semibold text-forest mb-1">Hypothetical Amount (₹)</label>
                    <input type="number" min={1000} step={1000} value={principalRupees} onChange={(e) => setPrincipalRupees(Number(e.target.value))} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2.5 font-bold tabular-nums" />
                  </div>
                  <div>
                    <label className="block font-semibold text-forest mb-1">Duration (Months)</label>
                    <select value={durationMonths} onChange={(e) => setDurationMonths(Number(e.target.value))} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2.5">
                      {[6, 9, 12, 18, 24].map((m) => <option key={m} value={m}>{m} months</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-forest mb-1">Illustrative Rate (% p.a.)</label>
                    <input type="number" min={0} max={36} value={interestPct} onChange={(e) => setInterestPct(Number(e.target.value))} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2.5 tabular-nums" />
                  </div>
                </div>
              )}

              {/* Core Assessment Summary */}
              <div className="grid sm:grid-cols-3 gap-4">
                <div className="fc-card-subtle p-4">
                  <div className="text-xs text-stone">Sustainable Simulated Installment</div>
                  <div className="text-xl font-bold text-forest tabular-nums mt-1">
                    {formatINR(assessment.timelineVerifiedInstallmentPaise)} / month
                  </div>
                  <div className="text-[11px] text-stone mt-1">
                    Up to {formatINR(assessment.hypotheticalAffordablePrincipalPaise)} principal ({assessment.suggestedDurationMonths}m)
                  </div>
                </div>
                <div className="fc-card-subtle p-4">
                  <div className="text-xs text-stone">Protected Cash Buffer Required</div>
                  <div className="text-xl font-bold text-ink tabular-nums mt-1">
                    {formatINR(assessment.requiredEmergencyBufferPaise)}
                  </div>
                  <div className="text-[11px] text-stone mt-1">14 days of essential & work expenses</div>
                </div>
                <div className="fc-card-subtle p-4 flex flex-col justify-between">
                  <div className="text-xs text-stone">Stress Classification</div>
                  <div className="mt-1">
                    <StressStatusBadge status={suite.expected.stressClassification} label={suite.expected.stressClassification.replace(/_/g, " ")} />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      saveFinancialPlan({
                        title: purposeLabel,
                        principalPaise: principalRupees * 100,
                        durationMonths,
                        annualInterestBps: Math.round(interestPct * 100),
                        frequency,
                        installmentPaise: suite.expected.installmentAmountPaise,
                      })
                    }
                    className="text-left text-xs font-semibold text-jade hover:underline mt-2"
                  >
                    Save simulation →
                  </button>
                </div>
              </div>

              {/* 3 Mandatory Scenarios */}
              <div className="grid md:grid-cols-3 gap-4 text-xs">
                {[suite.optimistic, suite.expected, suite.adverse].map((s) => (
                  <div key={s.kind} className="rounded-xl border border-hairline bg-white p-4 space-y-2">
                    <div className="font-bold text-forest">{s.name}</div>
                    <div className="text-lg font-bold tabular-nums">{formatINR(s.installmentAmountPaise)} / {frequency}</div>
                    <div className="flex justify-between text-stone"><span>Min Balance</span><span className="font-semibold tabular-nums">{formatINR(s.minimumBalancePaise)}</span></div>
                    <div className="flex justify-between text-stone"><span>Shortfall Days</span><span className="font-semibold tabular-nums">{s.shortfallDays}d</span></div>
                  </div>
                ))}
              </div>

              {/* Adaptive Repayment Cadences */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-forest">Explore Adaptive Repayment Options</h3>
                  <div className="flex gap-1.5 text-xs">
                    {(["weekly", "fortnightly", "monthly", "payout_aligned"] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setFrequency(f)}
                        className={`rounded-lg border px-2.5 py-1 capitalize font-semibold ${
                          frequency === f ? "bg-forest text-white border-forest" : "bg-ivory border-hairline text-stone"
                        }`}
                      >
                        {f.replace(/_/g, " ")}
                      </button>
                    ))}
                  </div>
                </div>

                {optimizer.feasibleCount === 0 ? (
                  <p className="text-xs text-[#9E3535] bg-[#FCECEC] p-3.5 rounded-xl">{optimizer.infeasibilityExplanation}</p>
                ) : (
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    {[
                      { lbl: "Lowest Stress", item: optimizer.recommendedByGoal.lowestStress },
                      { lbl: "Payout Aligned", item: optimizer.recommendedByGoal.bestPayoutAligned },
                      { lbl: "Lowest Cost", item: optimizer.recommendedByGoal.lowestCost },
                      { lbl: "Fastest", item: optimizer.recommendedByGoal.fastest },
                    ]
                      .filter((x) => x.item)
                      .map(({ lbl, item }) => (
                        <div key={lbl} className="fc-card-subtle p-3.5 space-y-1">
                          <div className="text-[11px] font-bold text-jade uppercase">{lbl}</div>
                          <div className="font-bold text-forest capitalize">{item!.frequency.replace(/_/g, " ")} · {item!.durationMonths}m</div>
                          <div className="font-semibold tabular-nums">{formatINR(item!.installmentPaise)} / cycle</div>
                          <div className="text-stone">Interest: {formatINR(item!.totalInterestPaise)}</div>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              {/* Expandable Fixed-Income Baseline Comparison */}
              <div className="border-t border-hairline pt-4">
                <button
                  type="button"
                  onClick={() => setShowBaselinePanel((v) => !v)}
                  className="text-xs font-semibold text-jade hover:underline"
                >
                  {showBaselinePanel ? "Hide fixed-income baseline comparison ↑" : "Compare against fixed-income baseline ↓"}
                </button>
                {showBaselinePanel && (
                  <div className="grid sm:grid-cols-2 gap-4 mt-3 text-xs">
                    <div className="fc-card-subtle p-4 space-y-1">
                      <div className="font-bold text-ink">Fixed-Income Baseline (Mean × 35%)</div>
                      <div>Monthly EMI: <strong className="tabular-nums">{formatINR(baselineCmp.baseline.proposedInstallmentPaise)}</strong></div>
                      <div>Shortfall days (90d): <strong>{baselineCmp.baseline.simulation.shortfallDays}d</strong></div>
                    </div>
                    <div className="rounded-xl border border-jade/40 bg-sage-soft/50 p-4 space-y-1">
                      <div className="font-bold text-forest">FlexiCredit Volatility-Aware ({frequency})</div>
                      <div>Installment: <strong className="tabular-nums">{formatINR(baselineCmp.flexicredit.feasibleInstallmentPaise)}</strong></div>
                      <div>Shortfall days (90d): <strong>{baselineCmp.flexicredit.simulation.shortfallDays}d</strong></div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {extras.savedPlans.length > 0 && (
              <div className="fc-card p-5 space-y-2 text-xs">
                <h3 className="font-bold text-forest">Saved Plan Simulations ({extras.savedPlans.length})</h3>
                {extras.savedPlans.map((p) => (
                  <div key={p.id} className="flex justify-between py-2 border-b border-hairline last:border-b-0">
                    <span className="font-semibold">{p.title} ({p.durationMonths}m · {p.frequency})</span>
                    <span className="tabular-nums font-bold text-forest">{formatINR(p.installmentPaise)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: DIGITAL TWIN */}
        {tab === "twin" && (
          <div className="fc-card p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-forest flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-sand" />
                  <span>FlexiTwin Financial Planner</span>
                </h2>
                <p className="text-xs text-stone">
                  Explore hypothetical changes without altering your saved transaction records.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={twinPast.length === 0}
                  onClick={() => {
                    const prev = twinPast[twinPast.length - 1];
                    if (!prev) return;
                    setTwinFuture((f) => [levers, ...f]);
                    setTwinPast((p) => p.slice(0, -1));
                    setLevers(prev);
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-hairline bg-ivory px-3 py-1.5 text-xs font-semibold text-forest disabled:opacity-40"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  <span>Undo</span>
                </button>
                <button
                  type="button"
                  disabled={twinFuture.length === 0}
                  onClick={() => {
                    const nxt = twinFuture[0];
                    if (!nxt) return;
                    setTwinPast((p) => [...p, levers]);
                    setTwinFuture((f) => f.slice(1));
                    setLevers(nxt);
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-hairline bg-ivory px-3 py-1.5 text-xs font-semibold text-forest disabled:opacity-40"
                >
                  <Redo2 className="h-3.5 w-3.5" />
                  <span>Redo</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateTwinLevers(() => DEFAULT_TWIN_LEVERS);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-ivory px-3 py-1.5 text-xs font-semibold text-forest"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
              </div>
            </div>

            {/* Scenario Templates */}
            <div className="flex flex-wrap gap-2 text-xs">
              {[
                { label: "Income drops 25%", patch: { ...DEFAULT_TWIN_LEVERS, dailyEarningsDeltaPct: -25 } },
                { label: "Miss 1 week of work", patch: { ...DEFAULT_TWIN_LEVERS, missedWorkingDaysPerMonth: 7 } },
                { label: "₹4,000 unexpected expense", patch: { ...DEFAULT_TWIN_LEVERS, unexpectedMedicalOrRepairPaise: 400_000 } },
                { label: "Fuel +20% & Rent +₹1,500", patch: { ...DEFAULT_TWIN_LEVERS, fuelPriceDeltaPct: 20, rentDeltaPaise: 150_000 } },
                { label: "Build ₹1,500/mo extra reserve", patch: { ...DEFAULT_TWIN_LEVERS, monthlyExtraEmergencySavingsPaise: 150_000 } },
              ].map((tpl) => (
                <button
                  key={tpl.label}
                  type="button"
                  onClick={() => updateTwinLevers(() => tpl.patch)}
                  className="rounded-full border border-hairline bg-ivory px-3 py-1.5 font-semibold text-forest hover:border-jade"
                >
                  {tpl.label}
                </button>
              ))}
            </div>

            <div className="grid lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-forest mb-1">Earnings Change ({levers.dailyEarningsDeltaPct}%)</label>
                  <input type="range" min={-50} max={50} step={5} value={levers.dailyEarningsDeltaPct} onChange={(e) => updateTwinLevers((p) => ({ ...p, dailyEarningsDeltaPct: Number(e.target.value) }))} className="w-full accent-forest" />
                </div>
                <div>
                  <label className="block font-semibold text-forest mb-1">Missed Working Days / Month ({levers.missedWorkingDaysPerMonth})</label>
                  <input type="range" min={0} max={15} value={levers.missedWorkingDaysPerMonth} onChange={(e) => updateTwinLevers((p) => ({ ...p, missedWorkingDaysPerMonth: Number(e.target.value) }))} className="w-full accent-forest" />
                </div>
                <div>
                  <label className="block font-semibold text-forest mb-1">Fuel Cost Change ({levers.fuelPriceDeltaPct}%)</label>
                  <input type="range" min={-20} max={50} step={5} value={levers.fuelPriceDeltaPct} onChange={(e) => updateTwinLevers((p) => ({ ...p, fuelPriceDeltaPct: Number(e.target.value) }))} className="w-full accent-forest" />
                </div>
                <div>
                  <label className="block font-semibold text-forest mb-1">Unexpected Expense Shock (₹)</label>
                  <input type="number" min={0} step={500} value={Math.round(levers.unexpectedMedicalOrRepairPaise / 100)} onChange={(e) => updateTwinLevers((p) => ({ ...p, unexpectedMedicalOrRepairPaise: rupeesToPaise(Number(e.target.value)) }))} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2 tabular-nums" />
                </div>
                <div className="flex gap-2 pt-2">
                  <input value={twinName} onChange={(e) => setTwinName(e.target.value)} className="flex-1 rounded-xl border border-hairline bg-ivory px-3 py-2" />
                  <button
                    type="button"
                    onClick={() => saveTwinScenario(twinName, levers as unknown as Record<string, unknown>)}
                    className="rounded-xl bg-forest px-4 py-2 font-semibold text-white"
                  >
                    Save
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7 space-y-4">
                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div className="fc-card-subtle p-3">
                    <div className="text-stone">Safe Capacity</div>
                    <div className="font-bold text-forest tabular-nums">{formatINR(twin.twinAssessment.timelineVerifiedInstallmentPaise)}/mo</div>
                  </div>
                  <div className="fc-card-subtle p-3">
                    <div className="text-stone">Min Projected Liquidity</div>
                    <div className="font-bold text-forest tabular-nums">{formatINR(twin.twinTimeline.minimumBalancePaise)}</div>
                  </div>
                  <div className="fc-card-subtle p-3">
                    <div className="text-stone">Shortfall Days</div>
                    <div className="font-bold text-ink tabular-nums">{twin.twinTimeline.shortfallDays}d</div>
                  </div>
                </div>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={twinChart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E1E3DD" />
                      <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(v: number) => `₹${v.toLocaleString("en-IN")}`} />
                      <Line type="monotone" dataKey="current" name="Current Baseline" stroke="#69776D" strokeDasharray="4 4" dot={false} />
                      <Line type="monotone" dataKey="modified" name="Simulated Scenario" stroke="#163A30" strokeWidth={2.5} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: BUDGETS & VIRTUAL SAVINGS SPACES */}
        {tab === "budgets" && (
          <div className="grid lg:grid-cols-12 gap-6">
            {/* Budgeting */}
            <div className="lg:col-span-6 fc-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-forest flex items-center gap-2">
                  <Compass className="h-5 w-5 text-jade" />
                  <span>Adaptive & Personal Budgets</span>
                </h2>
                <button
                  type="button"
                  onClick={() => void applyAdaptiveSuggestedBudgets()}
                  className="rounded-xl bg-sage-soft px-3 py-1.5 text-xs font-semibold text-forest hover:bg-sage"
                >
                  Apply Conservative Suggestions
                </button>
              </div>

              <div className="space-y-3 text-xs">
                {budgetProgress.map((item) => {
                  const barColor =
                    item.status === "exceeded"
                      ? "bg-[#9E3535]"
                      : item.status === "approaching_limit"
                        ? "bg-[#C6A477]"
                        : "bg-jade";
                  return (
                    <div key={item.budget.id} className="fc-card-subtle p-3.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <span className="font-bold text-forest">{item.budget.title}</span>
                          <span className="ml-2 rounded bg-white px-2 py-0.5 text-[10px] border border-hairline">
                            {item.budget.mode === "adaptive_conservative" ? "Simulated Suggestion" : "User-defined"} · {item.budget.period}
                          </span>
                        </div>
                        <button type="button" onClick={() => void deleteBudget(item.budget.id)} className="text-stone hover:text-[#9E3535]">
                          Remove
                        </button>
                      </div>
                      <div className="flex justify-between tabular-nums">
                        <span className="text-stone">Spent: {formatINR(item.spentPaise)}</span>
                        <span className="font-semibold text-forest">Limit: {formatINR(item.budget.limitPaise)} ({item.utilizationPct}%)</span>
                      </div>
                      <div className="h-2 rounded-full bg-white overflow-hidden">
                        <div className={`h-full ${barColor}`} style={{ width: `${Math.min(100, item.utilizationPct)}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await createBudget({
                    title: newBudgetTitle,
                    category: "fuel",
                    period: newBudgetPeriod,
                    mode: "fixed_user",
                    limitPaise: rupeesToPaise(newBudgetRupees),
                    protectEssentialFloor: true,
                    notifyAtPct: 80,
                    active: true,
                  });
                }}
                className="pt-3 border-t border-hairline grid grid-cols-12 gap-2 text-xs"
              >
                <input value={newBudgetTitle} onChange={(e) => setNewBudgetTitle(e.target.value)} className="col-span-5 rounded-xl border border-hairline bg-ivory px-2.5 py-2" />
                <input type="number" min={100} value={newBudgetRupees} onChange={(e) => setNewBudgetRupees(Number(e.target.value))} className="col-span-3 rounded-xl border border-hairline bg-ivory px-2.5 py-2 tabular-nums" />
                <select value={newBudgetPeriod} onChange={(e) => setNewBudgetPeriod(e.target.value as "weekly" | "monthly")} className="col-span-2 rounded-xl border border-hairline bg-ivory px-2 py-2">
                  <option value="weekly">Wk</option>
                  <option value="monthly">Mo</option>
                </select>
                <button type="submit" className="col-span-2 rounded-xl bg-forest text-white font-semibold">Add</button>
              </form>
            </div>

            {/* Virtual Savings Spaces & Payout Split */}
            <div className="lg:col-span-6 space-y-6">
              <div className="fc-card p-6 space-y-4">
                <h2 className="text-base font-bold text-forest flex items-center gap-2">
                  <PiggyBank className="h-5 w-5 text-jade" />
                  <span>Virtual Savings Spaces</span>
                </h2>
                <p className="text-[11px] text-stone">Virtual planning spaces only — not real bank accounts.</p>

                <div className="space-y-2.5 text-xs">
                  {state.savingsGoals.map((g) => {
                    const pct = Math.min(100, Math.round((g.currentAmountPaise / Math.max(1, g.targetAmountPaise)) * 100));
                    return (
                      <div key={g.id} className="fc-card-subtle p-3.5 space-y-2">
                        <div className="flex justify-between font-bold text-forest">
                          <span>{g.title}</span>
                          <span className="tabular-nums">{formatINR(g.currentAmountPaise)} / {formatINR(g.targetAmountPaise)}</span>
                        </div>
                        <div className="h-2 rounded-full bg-white overflow-hidden">
                          <div className="h-full bg-jade" style={{ width: `${pct}%` }} />
                        </div>
                        <button
                          type="button"
                          onClick={() => void contributeSavingsGoal(g.id, 50_000, "₹500 allocation")}
                          className="rounded-lg bg-forest px-3 py-1 text-[11px] font-semibold text-white"
                        >
                          + Add ₹500 virtual contribution
                        </button>
                      </div>
                    );
                  })}
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await createSavingsGoal(newGoalTitle, "vehicle_maintenance", rupeesToPaise(newGoalTargetRupees));
                  }}
                  className="grid grid-cols-12 gap-2 text-xs pt-2 border-t border-hairline"
                >
                  <input value={newGoalTitle} onChange={(e) => setNewGoalTitle(e.target.value)} className="col-span-6 rounded-xl border border-hairline bg-ivory px-2.5 py-2" />
                  <input type="number" min={500} value={newGoalTargetRupees} onChange={(e) => setNewGoalTargetRupees(Number(e.target.value))} className="col-span-4 rounded-xl border border-hairline bg-ivory px-2.5 py-2 tabular-nums" />
                  <button type="submit" className="col-span-2 rounded-xl bg-jade text-white font-semibold">Add</button>
                </form>

                {/* Reverse Goal Planner snippet */}
                <div className="rounded-xl bg-ivory p-3.5 text-xs space-y-1">
                  <div className="font-bold text-forest flex items-center gap-1.5">
                    <Target className="h-3.5 w-3.5 text-jade" />
                    <span>Reverse Goal Readiness: {goalPlan.goalTitle}</span>
                  </div>
                  <p className="text-stone">{goalPlan.roadmapSteps[0]?.detail}</p>
                </div>
              </div>

              <div className="fc-card p-6 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-forest">Smart Payout Split (FlexiSplit)</h3>
                  <input type="number" min={100} value={splitPayoutRupees} onChange={(e) => setSplitPayoutRupees(Number(e.target.value))} className="w-24 rounded-lg border border-hairline bg-ivory px-2 py-1 font-bold tabular-nums" />
                </div>
                {split.buckets.slice(0, 4).map((b) => (
                  <div key={b.key} className="space-y-1">
                    <div className="flex justify-between">
                      <span>{b.label} ({b.percentage}%)</span>
                      <span className="font-bold text-forest tabular-nums">{formatINR(b.amountPaise)}</span>
                    </div>
                    <input type="range" min={0} max={100} value={b.percentage} onChange={(e) => setSplitPct((p) => ({ ...p, [b.key]: Number(e.target.value) }))} className="w-full accent-jade" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB: FLEXI COMPARE */}
        {tab === "compare" && (
          <div className="fc-card p-6 space-y-5 text-xs">
            <div>
              <h2 className="text-base font-bold text-forest flex items-center gap-2">
                <GitCompare className="h-5 w-5 text-jade" />
                <span>Flexi Compare — Multi-Scenario & Repayment Trade-Off Studio</span>
              </h2>
              <p className="text-stone mt-0.5">
                Compare hypothetical options side-by-side by total cost, periodic burden, and buffer margin rather than declaring one universal winner.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block font-semibold text-forest mb-1">Option A Amount (₹)</label>
                <input type="number" min={2000} step={1000} value={compareLoanA} onChange={(e) => setCompareLoanA(Number(e.target.value))} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-forest mb-1">Option A Months</label>
                <input type="number" min={3} max={60} value={compareMonthsA} onChange={(e) => setCompareMonthsA(Number(e.target.value))} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-forest mb-1">Option B Amount (₹)</label>
                <input type="number" min={2000} step={1000} value={compareLoanB} onChange={(e) => setCompareLoanB(Number(e.target.value))} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-forest mb-1">Option B Months</label>
                <input type="number" min={3} max={60} value={compareMonthsB} onChange={(e) => setCompareMonthsB(Number(e.target.value))} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2" />
              </div>
            </div>
            {(() => {
              const aMonthly = calcEmiSummary({ principalPaise: rupeesToPaise(compareLoanA), annualInterestBps: interestPct * 100, durationMonths: compareMonthsA, frequency: "monthly" });
              const bMonthly = calcEmiSummary({ principalPaise: rupeesToPaise(compareLoanB), annualInterestBps: interestPct * 100, durationMonths: compareMonthsB, frequency: "monthly" });
              const bFortnightly = calcEmiSummary({ principalPaise: rupeesToPaise(compareLoanB), annualInterestBps: interestPct * 100, durationMonths: compareMonthsB, frequency: "fortnightly" });
              const ceiling = assessment.timelineVerifiedInstallmentPaise;
              const rows = [
                { title: `Option A (${compareMonthsA}m Monthly)`, inst: aMonthly.installmentPaise, totalInt: aMonthly.totalInterestPaise, fit: aMonthly.installmentPaise <= ceiling },
                { title: `Option B (${compareMonthsB}m Monthly)`, inst: bMonthly.installmentPaise, totalInt: bMonthly.totalInterestPaise, fit: bMonthly.installmentPaise <= ceiling },
                { title: `Option B (${compareMonthsB}m Fortnightly ×2/mo)`, inst: bFortnightly.installmentPaise * 2, totalInt: bFortnightly.totalInterestPaise, fit: bFortnightly.installmentPaise * 2 <= ceiling },
              ];
              return (
                <div className="grid sm:grid-cols-3 gap-4">
                  {rows.map((r) => (
                    <div key={r.title} className="fc-card-subtle p-4 space-y-2">
                      <div className="font-bold text-forest">{r.title}</div>
                      <div>Monthly burden: <strong className="tabular-nums">{formatINR(r.inst)}</strong></div>
                      <div>Est. interest cost: <strong className="tabular-nums">{formatINR(r.totalInt)}</strong></div>
                      <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${r.fit ? "bg-[#E9F4EE] text-[#1F6445]" : "bg-[#FCEBEB] text-[#9B3434]"}`}>
                        {r.fit ? "Within Conservative Ceiling" : "Exceeds Conservative Ceiling"}
                      </span>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        )}

        {/* TAB: FLEXI LIFE & OPPORTUNITIES */}
        {tab === "life" && (
          <div className="grid lg:grid-cols-12 gap-6 text-xs">
            <div className="lg:col-span-6 fc-card p-6 space-y-4">
              <h2 className="text-base font-bold text-forest flex items-center gap-2">
                <HeartPulse className="h-5 w-5 text-jade" />
                <span>Flexi Life — Major Life-Event Scenario Planner</span>
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-forest mb-1">Life Event Type</label>
                  <select value={lifeType} onChange={(e) => setLifeType(e.target.value as LifeEventType)} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2">
                    <option value="vehicle_purchase">Vehicle purchase</option>
                    <option value="relocation">City relocation</option>
                    <option value="start_business">Start small business</option>
                    <option value="education">Education fees</option>
                    <option value="marriage">Marriage event</option>
                    <option value="family_emergency">Family emergency</option>
                    <option value="career_shift">Career / skill transition</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-forest mb-1">Scenario Label</label>
                  <input value={lifeTitle} onChange={(e) => setLifeTitle(e.target.value)} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2" />
                </div>
                <div>
                  <label className="block font-semibold text-forest mb-1">Total Cost (₹)</label>
                  <input type="number" min={1000} step={2000} value={lifeCostRupees} onChange={(e) => setLifeCostRupees(Number(e.target.value))} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2" />
                </div>
                <div>
                  <label className="block font-semibold text-forest mb-1">Hypothetical Credit Share ({lifeCreditPct}%)</label>
                  <input type="range" min={0} max={90} value={lifeCreditPct} onChange={(e) => setLifeCreditPct(Number(e.target.value))} className="w-full accent-forest" />
                </div>
              </div>
              {(() => {
                const lifeRes = planLifeEventScenario(state.profile, assessment, {
                  eventType: lifeType,
                  title: lifeTitle,
                  upfrontCostPaise: rupeesToPaise(lifeCostRupees),
                  ongoingMonthlyChangePaise: 50_000,
                  incomeDeltaPct: lifeType === "vehicle_purchase" || lifeType === "start_business" ? 12 : 0,
                  horizonMonths: lifeHorizonMonths,
                  useHypotheticalCreditPct: lifeCreditPct,
                  loanAnnualInterestBps: 1400,
                });
                return (
                  <div className="fc-card-subtle p-4 space-y-2">
                    <div className="flex justify-between"><span>Upfront savings required:</span><strong className="tabular-nums">{formatINR(lifeRes.savingsNeededUpfrontPaise)}</strong></div>
                    <div className="flex justify-between"><span>Hypothetical installment ({lifeHorizonMonths}m):</span><strong className="tabular-nums">{formatINR(lifeRes.estimatedMonthlyInstallmentPaise)}/mo</strong></div>
                    <div className="flex justify-between"><span>Recommended pre-save window:</span><strong>{lifeRes.recommendedPreSaveMonths} months</strong></div>
                    <p className="text-stone pt-1">{lifeRes.guidance}</p>
                  </div>
                );
              })()}
            </div>

            <div className="lg:col-span-6 fc-card p-6 space-y-4">
              <h2 className="text-base font-bold text-forest flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-jade" />
                <span>Flexi Opportunities — Earnings Upside Explorer</span>
              </h2>
              <p className="text-stone">Model hypothetical extra hours, equipment upgrades, or freelancing using your own assumptions — zero invented job guarantees.</p>
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-semibold text-forest mb-1">Extra Rev / Mo (₹)</label>
                  <input type="number" min={0} step={500} value={oppExtraRevRupees} onChange={(e) => setOppExtraRevRupees(Number(e.target.value))} className="w-full rounded-xl border border-hairline bg-ivory px-2.5 py-2" />
                </div>
                <div>
                  <label className="block font-semibold text-forest mb-1">Added Costs / Mo</label>
                  <input type="number" min={0} step={200} value={oppExtraCostRupees} onChange={(e) => setOppExtraCostRupees(Number(e.target.value))} className="w-full rounded-xl border border-hairline bg-ivory px-2.5 py-2" />
                </div>
                <div>
                  <label className="block font-semibold text-forest mb-1">Upfront Gear (₹)</label>
                  <input type="number" min={0} step={500} value={oppUpfrontRupees} onChange={(e) => setOppUpfrontRupees(Number(e.target.value))} className="w-full rounded-xl border border-hairline bg-ivory px-2.5 py-2" />
                </div>
              </div>
              {(() => {
                const oppRes = evaluateIncomeOpportunity(assessment, {
                  label: "Extra work scenario",
                  extraMonthlyRevenuePaise: rupeesToPaise(oppExtraRevRupees),
                  extraOperatingCostPaise: rupeesToPaise(oppExtraCostRupees),
                  upfrontEquipmentPaise: rupeesToPaise(oppUpfrontRupees),
                  uncertaintyHaircutPct: 20,
                });
                return (
                  <div className="fc-card-subtle p-4 space-y-2">
                    <div className="flex justify-between"><span>Conservative net gain (after 20% haircut):</span><strong className="text-[#1F6445] tabular-nums">{formatINR(oppRes.netMonthlyGainConservativePaise)}/mo</strong></div>
                    <div className="flex justify-between"><span>Estimated equipment payback:</span><strong>{oppRes.paybackMonths === null ? "Not recouped" : `${oppRes.paybackMonths} months`}</strong></div>
                    <div className="flex justify-between"><span>Updated monthly surplus:</span><strong className="tabular-nums">{formatINR(oppRes.improvedSurplusPaise)}</strong></div>
                    <p className="text-stone pt-1">{oppRes.tradeOffSummary}</p>
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* TAB: FLEXI RECOVERY */}
        {tab === "recovery" && (
          <div className="fc-card p-6 space-y-5 text-xs">
            <div>
              <h2 className="text-base font-bold text-forest flex items-center gap-2">
                <LifeBuoy className="h-5 w-5 text-jade" />
                <span>Flexi Recovery — Disruption & Cash-Buffer Resilience Planner</span>
              </h2>
              <p className="text-stone">Simulate lost work days, vehicle breakdowns, medical bills, or payout delays to plan recovery budgets without guaranteeing outcomes.</p>
            </div>
            <div className="grid sm:grid-cols-4 gap-3">
              <div>
                <label className="block font-semibold text-forest mb-1">Lost Income Weeks</label>
                <input type="number" min={0} max={16} value={recWeeksLost} onChange={(e) => setRecWeeksLost(Number(e.target.value))} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-forest mb-1">Unexpected Shock (₹)</label>
                <input type="number" min={0} step={1000} value={recShockRupees} onChange={(e) => setRecShockRupees(Number(e.target.value))} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-forest mb-1">Payout Delay (Days)</label>
                <input type="number" min={0} max={30} value={recDelayDays} onChange={(e) => setRecDelayDays(Number(e.target.value))} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-forest mb-1">Temporary Essential Trim (%)</label>
                <input type="number" min={0} max={35} value={recEssentialCutPct} onChange={(e) => setRecEssentialCutPct(Number(e.target.value))} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2" />
              </div>
            </div>
            {(() => {
              const rec = planFinancialRecovery(assessment, {
                lostIncomeWeeks: recWeeksLost,
                emergencyMedicalOrRepairPaise: rupeesToPaise(recShockRupees),
                operatingCostIncreasePct: 10,
                payoutDelayDays: recDelayDays,
                essentialCutPct: recEssentialCutPct,
              });
              return (
                <div className="space-y-4">
                  <div className="grid sm:grid-cols-4 gap-3">
                    <div className="fc-card-subtle p-3.5"><div className="text-stone">Total Disruption Impact</div><div className="text-lg font-bold text-[#9B3434] tabular-nums">{formatINR(rec.totalShockPaise)}</div></div>
                    <div className="fc-card-subtle p-3.5"><div className="text-stone">Projected Reserve Gap</div><div className="text-lg font-bold text-forest tabular-nums">{formatINR(rec.projectedShortfallPaise)}</div></div>
                    <div className="fc-card-subtle p-3.5"><div className="text-stone">Estimated Recovery Window</div><div className="text-lg font-bold text-jade">{rec.estimatedRecoveryMonths} months</div></div>
                    <div className="fc-card-subtle p-3.5"><div className="text-stone">Temp. Reduced Installment</div><div className="text-lg font-bold text-forest tabular-nums">{formatINR(rec.revisedSafeInstallmentPaise)}/mo</div></div>
                  </div>
                  <ul className="list-disc pl-5 space-y-1 text-stone">
                    {rec.recommendedActions.map((a, idx) => <li key={idx}>{a}</li>)}
                  </ul>
                  <p className="text-[11px] text-stone">{rec.disclaimer}</p>
                </div>
              );
            })()}
          </div>
        )}

        {/* TAB: FLEXI TRAVEL */}
        {tab === "travel" && (
          <div className="fc-card p-6 space-y-5 text-xs">
            <div>
              <h2 className="text-base font-bold text-forest flex items-center gap-2">
                <Plane className="h-5 w-5 text-jade" />
                <span>Flexi Travel — Trip Budget & Savings Timeline Planner</span>
              </h2>
              <p className="text-stone">Calculate total trip funding requirements including contingency reserves and impact on monthly cash flow. Planning simulation only.</p>
            </div>
            <div className="grid sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <div className="lg:col-span-2">
                <label className="block font-semibold text-forest mb-1">Trip Name</label>
                <input value={tripLabel} onChange={(e) => setTripLabel(e.target.value)} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-forest mb-1">Months Away</label>
                <input type="number" min={1} max={36} value={tripMonths} onChange={(e) => setTripMonths(Number(e.target.value))} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-forest mb-1">Transport (₹)</label>
                <input type="number" min={0} step={500} value={tripTicketRupees} onChange={(e) => setTripTicketRupees(Number(e.target.value))} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-forest mb-1">Stay (₹)</label>
                <input type="number" min={0} step={500} value={tripStayRupees} onChange={(e) => setTripStayRupees(Number(e.target.value))} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-forest mb-1">Food & Activities</label>
                <input type="number" min={0} step={500} value={tripFoodActRupees} onChange={(e) => setTripFoodActRupees(Number(e.target.value))} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2" />
              </div>
            </div>
            {(() => {
              const tp = calculateTravelPlan(assessment, {
                destinationLabel: tripLabel,
                travelersCount: 2,
                monthsUntilTrip: tripMonths,
                travelTicketPaise: rupeesToPaise(tripTicketRupees),
                accommodationPaise: rupeesToPaise(tripStayRupees),
                transportLocalPaise: 100_000,
                foodPaise: rupeesToPaise(tripFoodActRupees),
                activitiesPaise: 0,
                emergencyReservePct: tripBufferPct,
              });
              return (
                <div className="fc-card-subtle p-4 grid sm:grid-cols-4 gap-3 items-center">
                  <div><div className="text-stone">Total Target (incl. {tripBufferPct}% buffer)</div><div className="font-bold text-base text-forest tabular-nums">{formatINR(tp.totalRequiredPaise)}</div></div>
                  <div><div className="text-stone">Monthly Savings Needed</div><div className="font-bold text-base text-jade tabular-nums">{formatINR(tp.requiredMonthlySavingsPaise)}/mo</div></div>
                  <div><div className="text-stone">Conservative Surplus Share</div><div className="font-bold text-base text-ink tabular-nums">{tp.surplusImpactPct}%</div></div>
                  <div>
                    <button
                      type="button"
                      onClick={() => void createSavingsGoal(`Trip: ${tripLabel}`, "family_expenses", tp.totalRequiredPaise)}
                      className="rounded-xl bg-forest px-3.5 py-2 font-semibold text-white"
                    >
                      + Create Virtual Savings Goal
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </div>
    </AppShell>
  );
}
