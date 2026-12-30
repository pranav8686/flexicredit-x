"use client";

import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Calendar,
  CheckCircle2,
  Compass,
  Eye,
  EyeOff,
  Layers,
  Minus,
  Palette,
  PiggyBank,
  Plus,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  User,
  X,
} from "lucide-react";
import { Line, LineChart, ResponsiveContainer, Tooltip } from "recharts";
import { THEME_LIST } from "@flexicredit/design-tokens";
import { CURATED_DEMO_SPECS } from "@flexicredit/dataset-factory";
import { getDictionary } from "@flexicredit/localization";
import { formatINR, getTodayIST, rupeesToPaise } from "@flexicredit/utilities";
import type {
  BriefPeriod,
  ExpenseCategory,
  ExpenseNature,
  FinanceWorkspaceScope,
  IncomeSourceType,
} from "@flexicredit/shared-types";
import { useFlexiStore } from "@/context/FlexiStoreContext";
import { AppShell } from "@/components/AppShell";
import { StressStatusBadge } from "@/components/StatusBadge";
import { AnimatedCounter, OdometerText, TiltGlassCard } from "@/components/SignatureMotion";

const Flexi3DCashFlow = dynamic(
  () => import("@/components/Flexi3DCashFlow").then((m) => m.Flexi3DCashFlow),
  {
    ssr: false,
    loading: () => (
      <div className="h-[460px] rounded-2xl border border-emerald-900/40 bg-[#071312] animate-pulse" />
    ),
  },
);

const WIDGET_LABELS: Record<string, string> = {
  wallet: "Signature Balance Card",
  flow3d: "Luminous Money Flow Builder",
  resilience: "Resilience & Platform Risk",
  pulse: "Flexi Pulse Briefing",
  cashstrip: "7-Day Runway & Pinned Goal",
  kpis: "Income, Expenses & Surplus",
  trend: "Cash-Flow & Affordability Trend",
  actions: "Quick Actions",
  activity: "Upcoming & Recent Activity",
};

const QUICK_INCOME_PRESETS: Array<{
  label: string;
  rupees: number;
  sourceType: IncomeSourceType;
  sourceName: string;
  scope: "personal" | "business";
}> = [
  { label: "Delivery Payout · ₹850", rupees: 850, sourceType: "delivery_payout", sourceName: "Delivery App Payout", scope: "business" },
  { label: "Ride Earnings · ₹1,200", rupees: 1200, sourceType: "ride_sharing_earning", sourceName: "Ride-Share Payout", scope: "business" },
  { label: "Freelance Milestone · ₹3,500", rupees: 3500, sourceType: "freelance_payment", sourceName: "Client Milestone", scope: "business" },
  { label: "Daily Wage · ₹700", rupees: 700, sourceType: "daily_wage", sourceName: "Daily Shift Wage", scope: "personal" },
];

const QUICK_EXPENSE_PRESETS: Array<{
  label: string;
  rupees: number;
  category: ExpenseCategory;
  nature: ExpenseNature;
  description: string;
  scope: "personal" | "business";
}> = [
  { label: "Fuel · ₹320", rupees: 320, category: "fuel", nature: "business_cost", description: "Two-wheeler / cab fuel", scope: "business" },
  { label: "Groceries · ₹450", rupees: 450, category: "groceries", nature: "essential", description: "Household groceries", scope: "personal" },
  { label: "Maintenance · ₹600", rupees: 600, category: "business_cost", nature: "business_cost", description: "Vehicle / gear upkeep", scope: "business" },
  { label: "Rent Share · ₹4,500", rupees: 4500, category: "housing", nature: "essential", description: "Monthly housing rent", scope: "personal" },
];

const SCOPES: Array<{ id: FinanceWorkspaceScope; label: string; icon: typeof Layers }> = [
  { id: "combined", label: "Combined", icon: Layers },
  { id: "personal", label: "Personal", icon: User },
  { id: "business", label: "Business", icon: Briefcase },
];

export default function HomeDashboardPage() {
  const {
    state,
    extras,
    toggleHideBalances,
    assessment,
    briefDaily,
    briefWeekly,
    briefMonthly,
    forecast30,
    language,
    interfaceMode,
    setInterfaceMode,
    workspaceScope,
    setWorkspaceScope,
    businessSummary,
    subscriptionSummary,
    updateStudioPreferences,
    resetStudioPreferences,
    addIncome,
    addExpense,
    contributeSavingsGoal,
    loadSampleProfile,
    themeId,
    appearanceMode,
    setTheme,
    setAppearanceMode,
    resolvedPalette,
  } = useFlexiStore();
  const dict = getDictionary(language);

  const [pulseTab, setPulseTab] = useState<BriefPeriod>(extras.studioPreferences.pulseCadence ?? "weekly");
  const [studioOpen, setStudioOpen] = useState(false);

  // In-place Quick-Add Drawer state
  const [quickOpen, setQuickOpen] = useState(false);
  const [quickKind, setQuickKind] = useState<"income" | "expense">("income");
  const [quickRupees, setQuickRupees] = useState(850);
  const [quickLabel, setQuickLabel] = useState("Delivery App Payout");
  const [quickSourceType, setQuickSourceType] = useState<IncomeSourceType>("delivery_payout");
  const [quickExpenseCat, setQuickExpenseCat] = useState<ExpenseCategory>("fuel");
  const [quickExpenseNature, setQuickExpenseNature] = useState<ExpenseNature>("business_cost");
  const [quickEntryScope, setQuickEntryScope] = useState<"personal" | "business">("business");
  const [quickSaving, setQuickSaving] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [guideDismissed, setGuideDismissed] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setGuideDismissed(window.localStorage.getItem("flexicredit_guide_dismissed") === "1");
    }
  }, []);

  function dismissGuide() {
    setGuideDismissed(true);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("flexicredit_guide_dismissed", "1");
    }
  }

  const mask = (paise: number) => (extras.hideBalances ? "₹ •••••" : formatINR(paise));

  function openQuickAdd(kind: "income" | "expense") {
    setQuickKind(kind);
    if (kind === "income") {
      setQuickRupees(850);
      setQuickLabel("Delivery App Payout");
      setQuickSourceType("delivery_payout");
      setQuickEntryScope(workspaceScope === "personal" ? "personal" : "business");
    } else {
      setQuickRupees(320);
      setQuickLabel("Two-wheeler / cab fuel");
      setQuickExpenseCat("fuel");
      setQuickExpenseNature("business_cost");
      setQuickEntryScope(workspaceScope === "personal" ? "personal" : "business");
    }
    setQuickOpen(true);
  }

  async function handleQuickSave(e: React.FormEvent) {
    e.preventDefault();
    if (quickRupees <= 0) return;
    setQuickSaving(true);
    try {
      const today = getTodayIST();
      const amountPaise = rupeesToPaise(quickRupees);
      if (quickKind === "income") {
        await addIncome({
          date: today,
          amountPaise,
          sourceType: quickSourceType,
          sourceName: quickLabel.trim() || "Gig Payout",
          description: "Quick-added from Home dashboard",
          isRecurring: false,
          isReimbursementOrTransfer: false,
          workspaceScope: quickEntryScope,
        });
        setToastMsg(`Added income +${formatINR(amountPaise)} (${quickLabel || "Gig Payout"})`);
      } else {
        await addExpense({
          date: today,
          amountPaise,
          category: quickExpenseCat,
          nature: quickExpenseNature,
          description: quickLabel.trim() || quickExpenseCat.replace(/_/g, " "),
          isRecurring: false,
          workspaceScope: quickEntryScope,
        });
        setToastMsg(`Added expense -${formatINR(amountPaise)} (${quickExpenseCat.replace(/_/g, " ")})`);
      }
      setQuickOpen(false);
    } finally {
      setQuickSaving(false);
    }
  }

  const sparkline = useMemo(
    () =>
      forecast30.points.slice(0, 14).map((p, idx) => ({
        i: `Day ${idx + 1}`,
        val: Math.round(p.projectedCumulativeLiquidityPaise / 100),
      })),
    [forecast30.points],
  );

  const scopeMetrics = useMemo(() => {
    if (workspaceScope === "business") {
      return {
        label: "Simulated Business Cash & Profit",
        balancePaise: Math.max(0, businessSummary.netOperatingProfitPaise),
        incomePaise: businessSummary.grossBusinessRevenuePaise,
        expensePaise: businessSummary.operatingExpensesPaise,
      };
    }
    if (workspaceScope === "personal") {
      return {
        label: "Simulated Personal Liquid Balance",
        balancePaise: state.profile.currentLiquidBalancePaise,
        incomePaise: businessSummary.personalIncomePaise,
        expensePaise: businessSummary.personalExpensesPaise,
      };
    }
    return {
      label: "Available synthetic balance",
      balancePaise: state.profile.currentLiquidBalancePaise,
      incomePaise: assessment.conservativeMonthlyIncomePaise,
      expensePaise: assessment.monthlyEssentialExpensesPaise + assessment.monthlyBusinessCostsPaise,
    };
  }, [
    workspaceScope,
    businessSummary,
    state.profile.currentLiquidBalancePaise,
    assessment.conservativeMonthlyIncomePaise,
    assessment.monthlyEssentialExpensesPaise,
    assessment.monthlyBusinessCostsPaise,
  ]);

  const activeBrief =
    pulseTab === "daily" ? briefDaily : pulseTab === "monthly" ? briefMonthly : briefWeekly;

  const recentItems = useMemo(() => {
    const merged = [
      ...state.incomes.slice(0, 4).map((i) => ({
        id: i.id,
        title: i.sourceName,
        date: i.date,
        kind: "income" as const,
        amountPaise: i.amountPaise,
      })),
      ...state.expenses.slice(0, 4).map((e) => ({
        id: e.id,
        title: e.category.replace(/_/g, " "),
        date: e.date,
        kind: "expense" as const,
        amountPaise: e.amountPaise,
      })),
    ]
      .sort((a, b) => (a.date < b.date ? 1 : -1))
      .slice(0, 4);
    return merged;
  }, [state.incomes, state.expenses]);

  const activeGoal = state.savingsGoals[0] ?? null;
  const next7Forecast = useMemo(() => forecast30.points.slice(0, 7), [forecast30.points]);
  const min7DayLiquidityPaise = useMemo(
    () =>
      next7Forecast.length > 0
        ? Math.min(...next7Forecast.map((p) => p.projectedCumulativeLiquidityPaise))
        : state.profile.currentLiquidBalancePaise,
    [next7Forecast, state.profile.currentLiquidBalancePaise],
  );
  const hhiPct = Math.round(assessment.volatility.hhiConcentration * 100);
  const coverageLabel =
    assessment.requiredEmergencyBufferPaise > 0
      ? `${assessment.emergencyCoverageDays} days essential coverage`
      : "Add monthly expenses to compute coverage days";

  const widgetOrder = extras.studioPreferences.widgetOrder;
  const hiddenSet = new Set(extras.studioPreferences.hiddenWidgets);
  const compact = extras.studioPreferences.density === "compact";

  const cycleScope = (dir: -1 | 1) => {
    const idx = SCOPES.findIndex((s) => s.id === workspaceScope);
    const next = SCOPES[(idx + dir + SCOPES.length) % SCOPES.length]!;
    setWorkspaceScope(next.id);
  };

  const moveWidget = (key: string, dir: -1 | 1) => {
    const idx = widgetOrder.indexOf(key);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= widgetOrder.length) return;
    const next = [...widgetOrder];
    const [removed] = next.splice(idx, 1);
    if (removed) next.splice(target, 0, removed);
    updateStudioPreferences({ widgetOrder: next });
  };

  const toggleWidget = (key: string) => {
    const next = hiddenSet.has(key)
      ? extras.studioPreferences.hiddenWidgets.filter((k) => k !== key)
      : [...extras.studioPreferences.hiddenWidgets, key];
    updateStudioPreferences({ hiddenWidgets: next });
  };

  const renderWidget = (key: string) => {
    if (hiddenSet.has(key)) return null;

    if (key === "wallet") {
      return (
        <TiltGlassCard
          key="wallet"
          className={`rounded-2xl ${compact ? "p-5" : "p-6 sm:p-8"} text-on-primary shadow-md border border-white/15`}
          style={{
            background: `linear-gradient(135deg, ${resolvedPalette.primary} 0%, ${resolvedPalette.primaryHover} 65%, ${resolvedPalette.accent} 145%)`,
          }}
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-white/80">
                <span className="font-semibold">{scopeMetrics.label}</span>
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold">
                  Synthetic Balance Only
                </span>
              </div>
              <div className="font-heading text-3xl sm:text-4xl font-bold tabular-nums">
                <AnimatedCounter
                  valuePaise={scopeMetrics.balancePaise}
                  hidden={extras.hideBalances}
                  formatter={formatINR}
                />
              </div>
              <p className="text-xs text-white/75">
                Emergency buffer: {mask(state.profile.emergencyFundBalancePaise)} · {coverageLabel}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-xl bg-white/10 p-1 text-[11px]">
                <button
                  type="button"
                  aria-label="Previous workspace view"
                  onClick={() => cycleScope(-1)}
                  className="p-1.5 text-white/80 hover:text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                </button>
                {SCOPES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setWorkspaceScope(s.id)}
                    className={`rounded-lg px-2.5 py-1 font-semibold transition-colors ${
                      workspaceScope === s.id ? "bg-white text-[#262321]" : "text-white/85"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
                <button
                  type="button"
                  aria-label="Next workspace view"
                  onClick={() => cycleScope(1)}
                  className="p-1.5 text-white/80 hover:text-white"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={toggleHideBalances}
                aria-label={extras.hideBalances ? "Show financial amounts" : "Hide financial amounts"}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-xs font-semibold text-white hover:bg-white/25 min-touch"
              >
                {extras.hideBalances ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                <span className="hidden sm:inline">{extras.hideBalances ? "Show" : "Hide"}</span>
              </button>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-3">
              <span className="text-white/80">Simulated safe installment:</span>
              <span className="font-bold text-sm tabular-nums text-white">
                <AnimatedCounter
                  valuePaise={assessment.timelineVerifiedInstallmentPaise}
                  hidden={extras.hideBalances}
                  formatter={(p) => `${formatINR(p)}/mo`}
                />
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-white/75">Signature Wallet ·</span>
              <Link
                href="/plan"
                className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 font-semibold text-white hover:bg-white/25"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-sand" />
                <span>Open Repayment Plan →</span>
              </Link>
            </div>
          </div>
        </TiltGlassCard>
      );
    }

    if (key === "flow3d") {
      return <Flexi3DCashFlow key="flow3d" />;
    }

    if (key === "resilience") {
      const hhiLabel =
        hhiPct >= 65
          ? "Single-source heavy"
          : hhiPct >= 40
            ? "Moderately diversified"
            : hhiPct > 0
              ? "Well diversified"
              : "Insufficient history";
      const simple = interfaceMode === "simple";
      return (
        <section key="resilience" className="grid sm:grid-cols-3 gap-4">
          <div className="fc-card p-5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-stone">{simple ? "Financial Safety Score" : "Resilience Index"}</span>
              <span className="font-bold text-forest tabular-nums">
                <OdometerText text={`${assessment.resilienceIndex}/100`} />
              </span>
            </div>
            <div className="h-2 rounded-full bg-ivory overflow-hidden border border-hairline">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min(100, Math.max(4, assessment.resilienceIndex))}%`,
                  backgroundColor: resolvedPalette.primary,
                }}
              />
            </div>
            <p className="text-[11px] text-stone">
              {simple
                ? "How comfortably your savings and earnings handle ups and downs."
                : "Synthetic readiness score combining stability, buffer, and surplus."}
            </p>
          </div>

          <div className="fc-card p-5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-stone">{simple ? "Income Backup Variety" : "Source Concentration (HHI)"}</span>
              <span className="font-bold text-forest tabular-nums">
                <OdometerText text={`${hhiPct}%`} />
              </span>
            </div>
            <div className="h-2 rounded-full bg-ivory overflow-hidden border border-hairline">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min(100, Math.max(4, hhiPct))}%`,
                  backgroundColor: hhiPct >= 65 ? "#B57310" : resolvedPalette.accent,
                }}
              />
            </div>
            <p className="text-[11px] text-stone">
              {hhiLabel} · {simple ? "Earning from 2+ apps protects slow weeks." : "Diversifying apps reduces sudden payout dips."}
            </p>
          </div>

          <div className="fc-card p-5 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-stone">{simple ? "Net Work Profit" : "Net Business Take-Home"}</span>
              <TrendingUp className="h-3.5 w-3.5 text-jade" />
            </div>
            <div className="font-heading text-xl font-bold text-forest tabular-nums">
              {mask(businessSummary.netOperatingProfitPaise)}
            </div>
            <p className="text-[11px] text-stone">
              Gross {mask(businessSummary.grossBusinessRevenuePaise)} &minus; Work costs{" "}
              {mask(businessSummary.operatingExpensesPaise)}
            </p>
          </div>
        </section>
      );
    }

    if (key === "cashstrip") {
      const goalPct =
        activeGoal && activeGoal.targetAmountPaise > 0
          ? Math.min(100, Math.round((activeGoal.currentAmountPaise / activeGoal.targetAmountPaise) * 100))
          : 0;
      const activeObligationsTotalPaise = state.obligations
        .filter((o) => o.active)
        .reduce((acc, o) => acc + o.monthlyOrPeriodicAmountPaise, 0);

      const simple = interfaceMode === "simple";
      return (
        <section key="cashstrip" className="grid lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 fc-card p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-forest flex items-center gap-2">
                <Calendar className="h-4 w-4 text-jade" />
                <span>{simple ? "Next 7 Days Safety Cushion" : "7-Day Liquidity & Obligations Runway"}</span>
              </h2>
              <Link href="/plan" className="text-xs font-semibold text-jade hover:underline">
                Stress Test &rarr;
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="fc-card-subtle p-3">
                <div className="text-stone">{simple ? "Lowest Cash This Week" : "7-Day Low Point"}</div>
                <div
                  className={`font-bold text-base tabular-nums mt-0.5 ${
                    min7DayLiquidityPaise <= 0 ? "text-[#9E3535]" : "text-forest"
                  }`}
                >
                  {mask(min7DayLiquidityPaise)}
                </div>
              </div>
              <div className="fc-card-subtle p-3">
                <div className="text-stone">{simple ? "Monthly Fixed Bills" : "Monthly Obligations"}</div>
                <div className="font-bold text-base text-ink tabular-nums mt-0.5">
                  {mask(activeObligationsTotalPaise)}
                </div>
              </div>
              <div className="fc-card-subtle p-3">
                <div className="text-stone">Active Bills / EMIs</div>
                <div className="font-bold text-base text-forest tabular-nums mt-0.5">
                  {state.obligations.filter((o) => o.active).length} active
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 fc-card p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-forest flex items-center gap-2">
                <PiggyBank className="h-4 w-4 text-jade" />
                <span>{activeGoal ? activeGoal.title : "Emergency Savings Goal"}</span>
              </h2>
              <Link href="/plan?tab=budgets" className="text-xs font-semibold text-jade hover:underline">
                Goals &rarr;
              </Link>
            </div>
            {activeGoal ? (
              <>
                <div className="flex items-baseline justify-between text-xs">
                  <span className="font-bold text-forest tabular-nums">
                    {mask(activeGoal.currentAmountPaise)} / {mask(activeGoal.targetAmountPaise)}
                  </span>
                  <span className="font-semibold text-jade tabular-nums">{goalPct}% funded</span>
                </div>
                <div className="h-2 rounded-full bg-ivory border border-hairline overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${goalPct}%`, backgroundColor: resolvedPalette.accent }}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] text-stone">Syncs with emergency cushion</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await contributeSavingsGoal(activeGoal.id, 50_000, "Dashboard quick allocation");
                      setToastMsg(`Allocated +₹500 to ${activeGoal.title}`);
                    }}
                    className="rounded-lg bg-forest px-3 py-1.5 text-xs font-semibold text-white hover:bg-forest-hover"
                  >
                    +₹500 Top-up
                  </button>
                </div>
              </>
            ) : (
              <div className="fc-card-subtle p-3.5 flex items-center justify-between text-xs">
                <span className="text-stone">Set an emergency or purchase savings goal.</span>
                <Link href="/plan?tab=budgets" className="font-semibold text-forest hover:underline">
                  Create Goal &rarr;
                </Link>
              </div>
            )}
          </div>
        </section>
      );
    }

    if (key === "kpis") {
      const simple = interfaceMode === "simple";
      return (
        <section key="kpis" className="grid sm:grid-cols-3 gap-4">
          <div className="fc-card p-5 space-y-1 fc-pressable">
            <div className="text-xs text-stone">{simple ? "Dependable Pay / mo" : "Conservative Income / mo"}</div>
            <div className="font-heading text-2xl font-bold text-forest tabular-nums">
              <AnimatedCounter valuePaise={scopeMetrics.incomePaise} hidden={extras.hideBalances} formatter={formatINR} />
            </div>
            <div className="text-[11px] text-stone capitalize">
              {workspaceScope} scope · {assessment.volatility.classification.replace(/_/g, " ")}
            </div>
          </div>

          <div className="fc-card p-5 space-y-1 fc-pressable">
            <div className="text-xs text-stone">{simple ? "Must-Pay Living & Work Costs" : "Essential & Work Expenses / mo"}</div>
            <div className="font-heading text-2xl font-bold text-ink tabular-nums">
              <AnimatedCounter valuePaise={scopeMetrics.expensePaise} hidden={extras.hideBalances} formatter={formatINR} />
            </div>
            <div className="text-[11px] text-stone">
              Recurring tracked: {mask(subscriptionSummary.totalMonthlyRecurringPaise)}/mo
            </div>
          </div>

          <div className="fc-card p-5 space-y-1 fc-pressable">
            <div className="text-xs text-stone">{simple ? "Safe Monthly Spare Cash" : "Available Conservative Surplus"}</div>
            <div className="font-heading text-2xl font-bold text-jade tabular-nums">
              <AnimatedCounter
                valuePaise={assessment.availableConservativeSurplusPaise}
                hidden={extras.hideBalances}
                formatter={formatINR}
              />
            </div>
            <div className="text-[11px] text-stone">After buffer & existing obligations</div>
          </div>
        </section>
      );
    }

    if (key === "trend") {
      return (
        <section key="trend" className="fc-card p-5 grid sm:grid-cols-12 gap-4 items-center">
          <div className="sm:col-span-5 space-y-1">
            <div className="text-xs font-semibold text-forest">30-Day Liquidity Outlook</div>
            <p className="text-xs text-stone leading-relaxed">
              Rolling cash-flow projection from your synthetic ledger. Inspect detailed paths inside Insights.
            </p>
            <div className="pt-1 flex items-center gap-2">
              <StressStatusBadge
                status={assessment.stressClassification}
                label={dict.stressLabels[assessment.stressClassification]}
              />
              <Link href="/insights" className="text-xs font-semibold text-jade hover:underline">
                Full Forecast →
              </Link>
            </div>
          </div>
          <div className="sm:col-span-7 h-28">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={sparkline}>
                <Tooltip
                  formatter={(v: number) => (extras.hideBalances ? "₹ •••••" : `₹${v.toLocaleString("en-IN")}`)}
                  contentStyle={{ borderRadius: 12, fontSize: 11 }}
                />
                <Line
                  type="monotone"
                  dataKey="val"
                  stroke={resolvedPalette.accent}
                  strokeWidth={2.5}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      );
    }

    if (key === "actions") {
      return (
        <section key="actions" className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => openQuickAdd("income")}
            className="fc-card fc-pressable p-4 flex items-center justify-between hover:border-jade transition-colors min-touch text-left"
          >
            <span className="text-xs sm:text-sm font-semibold text-forest">{dict.simpleActions.addIncome}</span>
            <Plus className="h-4 w-4 text-jade shrink-0" />
          </button>
          <button
            type="button"
            onClick={() => openQuickAdd("expense")}
            className="fc-card fc-pressable p-4 flex items-center justify-between hover:border-jade transition-colors min-touch text-left"
          >
            <span className="text-xs sm:text-sm font-semibold text-forest">{dict.simpleActions.addExpense}</span>
            <Minus className="h-4 w-4 text-jade shrink-0" />
          </button>
          <Link
            href="/plan"
            className="fc-card fc-pressable p-4 flex items-center justify-between hover:border-jade transition-colors min-touch"
          >
            <span className="text-xs sm:text-sm font-semibold text-forest">{dict.simpleActions.checkAffordability}</span>
            <ShieldCheck className="h-4 w-4 text-jade shrink-0" />
          </Link>
          <Link
            href="/plan?tab=twin"
            className="fc-card fc-pressable p-4 flex items-center justify-between hover:border-jade transition-colors min-touch"
          >
            <span className="text-xs sm:text-sm font-semibold text-forest">FlexiTwin Pro</span>
            <Compass className="h-4 w-4 text-jade shrink-0" />
          </Link>
        </section>
      );
    }

    if (key === "pulse") {
      return (
        <section key="pulse" className="fc-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-forest flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-jade" />
              <span>Flexi Pulse — Personalized Briefing</span>
            </h2>
            <div className="flex items-center gap-1 rounded-xl border border-hairline bg-ivory p-1 text-xs">
              {(["daily", "weekly", "monthly"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    setPulseTab(p);
                    updateStudioPreferences({ pulseCadence: p });
                  }}
                  className={`rounded-lg px-2.5 py-1 font-semibold capitalize ${
                    pulseTab === p ? "bg-forest text-white" : "text-stone"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3 text-xs">
            <div className="fc-card-subtle p-3.5">
              <div className="text-stone">Income ({pulseTab})</div>
              <div className="font-bold text-base text-forest tabular-nums mt-0.5">
                {mask(activeBrief.incomeReceivedPaise)}
              </div>
            </div>
            <div className="fc-card-subtle p-3.5">
              <div className="text-stone">Expenses ({pulseTab})</div>
              <div className="font-bold text-base text-ink tabular-nums mt-0.5">
                {mask(activeBrief.expensesRecordedPaise)}
              </div>
            </div>
            <div className="fc-card-subtle p-3.5">
              <div className="text-stone">Projected Installment Safe Ceiling</div>
              <div className="font-bold text-base text-jade tabular-nums mt-0.5">
                {mask(activeBrief.projectedSafeInstallmentPaise)}/mo
              </div>
            </div>
          </div>

          <div className="fc-card-subtle p-4 space-y-1.5 text-xs">
            <div className="font-semibold text-forest">
              {activeBrief.stressNotice ?? "Cash buffer comfortably covers scheduled upcoming obligations."}
            </div>
            <p className="text-stone leading-relaxed">
              {(() => {
                const summaryText = activeBrief.highlights.filter(Boolean).slice(0, 3).join(" ");
                return extras.hideBalances
                  ? summaryText.replace(/₹[\d,]+/g, "₹ •••••")
                  : summaryText;
              })()}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-stone flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-jade" />
              <span>
                Window: {activeBrief.windowStart} to {activeBrief.windowEnd} · Obligations:{" "}
                {mask(activeBrief.upcomingObligationsPaise)}
              </span>
            </span>
            <Link href="/insights" className="font-semibold text-jade hover:underline">
              Open Flexi Radar →
            </Link>
          </div>
        </section>
      );
    }

    if (key === "activity") {
      return (
        <section key="activity" className="fc-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-forest">Recent Activity</h2>
            <div className="flex items-center gap-3 text-xs">
              <Link href="/activity?tab=subscriptions" className="font-semibold text-stone hover:text-forest">
                Subscriptions ({subscriptionSummary.subscriptions.length})
              </Link>
              <Link href="/activity" className="font-semibold text-jade hover:underline">
                View All →
              </Link>
            </div>
          </div>

          {recentItems.length === 0 ? (
            <div className="fc-card-subtle p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-bold text-forest">No transactions recorded yet</div>
                  <p className="text-xs text-stone mt-0.5">
                    Quick-add a gig payout or load a realistic 6-month synthetic persona to explore forecasting and stress simulations.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openQuickAdd("income")}
                  className="rounded-xl bg-forest px-4 py-2 text-xs font-semibold text-white hover:bg-forest-hover inline-flex items-center gap-1.5"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Quick-Add Payout</span>
                </button>
              </div>
              <div className="grid sm:grid-cols-3 gap-2.5 text-xs">
                {CURATED_DEMO_SPECS.slice(0, 3).map((spec) => (
                  <button
                    key={spec.id}
                    type="button"
                    onClick={async () => {
                      await loadSampleProfile(spec.id);
                      setToastMsg(`Loaded ${spec.displayName} (${spec.label})`);
                    }}
                    className="rounded-xl border border-hairline bg-surface p-3 text-left hover:border-jade transition-colors"
                  >
                    <div className="font-bold text-forest">{spec.label}</div>
                    <div className="text-[11px] text-stone mt-0.5">{spec.subtitle}</div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-2.5">
              {recentItems.map((tx) => (
                <div key={tx.id} className="flex items-center justify-between rounded-xl bg-ivory px-3.5 py-2.5 text-xs border border-hairline">
                  <div>
                    <div className="font-semibold text-ink capitalize">{tx.title}</div>
                    <div className="text-[11px] text-stone">{tx.date}</div>
                  </div>
                  <div className={`font-bold tabular-nums ${tx.kind === "income" ? "text-[#1F6445]" : "text-ink"}`}>
                    {tx.kind === "income" ? "+" : "-"}
                    {mask(tx.amountPaise)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      );
    }

    return null;
  };

  return (
    <AppShell
      title={dict.nav.home}
      contextualAction={{ label: dict.simpleActions.addIncome, href: "/activity?add=income" }}
    >
      <div className={compact ? "space-y-4" : "space-y-6"}>
        {/* Top Greeting + Studio Trigger */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold text-forest">
              {interfaceMode === "simple"
                ? `${state.profile.displayName} — Overview`
                : `Welcome back, ${state.profile.displayName.split(" ")[0]}`}
            </h1>
            <p className="text-xs sm:text-sm text-stone mt-0.5">
              {state.profile.isSyntheticDemo
                ? "Exploring explicitly labelled synthetic data · Balances and assessments are simulated."
                : "Your synchronized financial planning workspace · All assessments are simulated."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StressStatusBadge
              status={assessment.stressClassification}
              label={dict.stressLabels[assessment.stressClassification]}
            />
            <button
              type="button"
              onClick={() => openQuickAdd("income")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-3.5 py-2 text-xs font-semibold text-white hover:bg-forest-hover min-touch"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Quick Add</span>
            </button>
            <button
              type="button"
              onClick={() => setInterfaceMode(interfaceMode === "simple" ? "professional" : "simple")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-surface px-3 py-2 text-xs font-semibold text-forest hover:border-jade min-touch"
            >
              <span>{interfaceMode === "simple" ? "Detailed Terms" : "Easy Words"}</span>
            </button>
            <button
              type="button"
              onClick={() => setStudioOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-surface px-3 py-2 text-xs font-semibold text-forest hover:border-jade min-touch"
            >
              <Palette className="h-3.5 w-3.5 text-jade" />
              <span>Theme &amp; Studio</span>
            </button>
          </div>
        </div>

        {!guideDismissed && (
          <section className="fc-card p-4 sm:p-5 bg-sage-soft/35 border-jade/25">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="text-xs font-bold text-forest flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-jade" />
                <span>New here? 3 simple ways to plan around irregular pay</span>
              </div>
              <button
                type="button"
                onClick={dismissGuide}
                className="text-[11px] font-semibold text-stone hover:text-forest"
              >
                Hide tips &times;
              </button>
            </div>
            <div className="grid sm:grid-cols-3 gap-2.5 text-xs">
              <button
                type="button"
                onClick={() => openQuickAdd("income")}
                className="rounded-xl border border-hairline bg-surface p-3 text-left hover:border-jade transition-colors"
              >
                <div className="font-bold text-forest">1. Log a payout or expense</div>
                <div className="text-[11px] text-stone mt-0.5">Use 1-tap presets above in under 10 seconds.</div>
              </button>
              <Link
                href="/plan"
                className="rounded-xl border border-hairline bg-surface p-3 text-left hover:border-jade transition-colors"
              >
                <div className="font-bold text-forest">2. Check safe monthly limit</div>
                <div className="text-[11px] text-stone mt-0.5">Test good vs slow weeks before borrowing.</div>
              </Link>
              <Link
                href="/copilot"
                className="rounded-xl border border-hairline bg-surface p-3 text-left hover:border-jade transition-colors"
              >
                <div className="font-bold text-forest">3. Ask Flexi AI in EN / HI / MR</div>
                <div className="text-[11px] text-stone mt-0.5">Try &ldquo;What-If&rdquo; sliders with spoken or text answers.</div>
              </Link>
            </div>
          </section>
        )}

        {toastMsg && (
          <div className="rounded-xl border border-[#B7DFC7] bg-[#E9F5EE] px-4 py-2.5 text-xs text-[#1B5E42] flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{toastMsg}</span>
            </span>
            <button type="button" onClick={() => setToastMsg(null)} className="text-[#1B5E42] hover:opacity-70" aria-label="Dismiss message">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {quickOpen && (
          <div className="fixed inset-0 z-50 bg-black/35 flex items-end sm:items-center justify-center p-3 sm:p-4">
            <form
              onSubmit={handleQuickSave}
              className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl bg-surface border border-hairline shadow-xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-base font-bold text-forest">Quick-Add Transaction</h2>
                <button
                  type="button"
                  onClick={() => setQuickOpen(false)}
                  aria-label="Close Quick-Add"
                  className="p-1 text-stone hover:text-forest"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 rounded-xl bg-ivory p-1 border border-hairline text-xs">
                <button
                  type="button"
                  onClick={() => openQuickAdd("income")}
                  className={`rounded-lg py-2 font-semibold ${
                    quickKind === "income" ? "bg-forest text-white" : "text-stone"
                  }`}
                >
                  + Income
                </button>
                <button
                  type="button"
                  onClick={() => openQuickAdd("expense")}
                  className={`rounded-lg py-2 font-semibold ${
                    quickKind === "expense" ? "bg-forest text-white" : "text-stone"
                  }`}
                >
                  - Expense
                </button>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-stone">1-Tap Presets</div>
                <div className="flex flex-wrap gap-1.5">
                  {quickKind === "income"
                    ? QUICK_INCOME_PRESETS.map((p) => (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => {
                            setQuickRupees(p.rupees);
                            setQuickLabel(p.sourceName);
                            setQuickSourceType(p.sourceType);
                            setQuickEntryScope(p.scope);
                          }}
                          className="rounded-full border border-hairline bg-ivory px-2.5 py-1 text-[11px] font-semibold text-forest hover:border-jade"
                        >
                          {p.label}
                        </button>
                      ))
                    : QUICK_EXPENSE_PRESETS.map((p) => (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => {
                            setQuickRupees(p.rupees);
                            setQuickLabel(p.description);
                            setQuickExpenseCat(p.category);
                            setQuickExpenseNature(p.nature);
                            setQuickEntryScope(p.scope);
                          }}
                          className="rounded-full border border-hairline bg-ivory px-2.5 py-1 text-[11px] font-semibold text-forest hover:border-jade"
                        >
                          {p.label}
                        </button>
                      ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-forest mb-1">Amount (INR)</label>
                  <input
                    type="number"
                    min={1}
                    max={500000}
                    required
                    value={quickRupees}
                    onChange={(e) => setQuickRupees(Number(e.target.value))}
                    className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2 text-sm font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-forest mb-1">Workspace</label>
                  <select
                    value={quickEntryScope}
                    onChange={(e) => setQuickEntryScope(e.target.value as "personal" | "business")}
                    className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2 text-xs font-semibold"
                  >
                    <option value="business">Business / Gig</option>
                    <option value="personal">Personal</option>
                  </select>
                </div>
              </div>

              <div className="text-xs">
                <label className="block font-semibold text-forest mb-1">
                  {quickKind === "income" ? "Income Source" : "Description"}
                </label>
                <input
                  required
                  value={quickLabel}
                  onChange={(e) => setQuickLabel(e.target.value)}
                  className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2 text-sm"
                />
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <Link
                  href={quickKind === "income" ? "/activity?add=income" : "/activity?add=expense"}
                  className="text-xs font-semibold text-jade hover:underline"
                >
                  Full Activity form &rarr;
                </Link>
                <button
                  type="submit"
                  disabled={quickSaving}
                  className="rounded-xl bg-forest px-5 py-2.5 text-xs font-semibold text-white hover:bg-forest-hover disabled:opacity-50"
                >
                  {quickSaving ? "Saving..." : `Save ${quickKind === "income" ? "Income" : "Expense"}`}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Flexi Studio Drawer */}
        {studioOpen && (
          <section className="fc-card p-5 space-y-4 border-jade/40">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-forest">Flexi Studio — Widget & Density Controls</h2>
                <p className="text-xs text-stone">
                  Show, hide, reorder home widgets, and tune layout density. Synced cleanly with your profile.
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() =>
                    updateStudioPreferences({
                      density: compact ? "comfortable" : "compact",
                    })
                  }
                  className="rounded-lg border border-hairline bg-ivory px-3 py-1.5 font-semibold text-forest"
                >
                  Density: {compact ? "Compact" : "Comfortable"}
                </button>
                <button
                  type="button"
                  onClick={resetStudioPreferences}
                  className="rounded-lg border border-hairline bg-surface px-3 py-1.5 font-semibold text-stone hover:text-forest"
                >
                  Reset Default
                </button>
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-hairline">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-forest flex items-center gap-1.5">
                  <Palette className="h-3.5 w-3.5 text-jade" />
                  <span>Color Palette (10 Options · Synced Live)</span>
                </span>
                <div className="inline-flex rounded-lg border border-hairline bg-ivory p-0.5 text-[11px]">
                  {(["light", "dark", "system"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setAppearanceMode(m)}
                      className={`rounded-md px-2.5 py-1 font-semibold capitalize ${
                        appearanceMode === m ? "bg-forest text-white" : "text-stone hover:text-forest"
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                {THEME_LIST.map((t) => {
                  const active = themeId === t.id;
                  const sw = appearanceMode === "dark" ? t.dark : t.light;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTheme(t.id)}
                      className={`rounded-xl border p-2.5 text-left transition-all ${
                        active
                          ? "border-forest bg-sage-soft/50 ring-1 ring-forest/30"
                          : "border-hairline bg-ivory hover:border-jade"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="h-3.5 w-3.5 rounded-full border border-black/15" style={{ backgroundColor: sw.primary }} />
                        <span className="h-3.5 w-3.5 rounded-full border border-black/15" style={{ backgroundColor: sw.accent }} />
                        <span className="h-3.5 w-3.5 rounded-full border border-black/15" style={{ backgroundColor: sw.bg }} />
                      </div>
                      <div className="font-bold text-forest text-[11px] truncate">{t.name}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs pt-2 border-t border-hairline">
              {widgetOrder.map((key, idx) => {
                const visible = !hiddenSet.has(key);
                return (
                  <div key={key} className="fc-card-subtle p-3 flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 font-semibold text-forest cursor-pointer">
                      <input
                        type="checkbox"
                        checked={visible}
                        onChange={() => toggleWidget(key)}
                      />
                      <span>{WIDGET_LABELS[key] ?? key}</span>
                    </label>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveWidget(key, -1)}
                        className="rounded border border-hairline bg-surface px-1.5 py-0.5 text-[11px] disabled:opacity-40"
                        aria-label={`Move ${WIDGET_LABELS[key]} up`}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        disabled={idx === widgetOrder.length - 1}
                        onClick={() => moveWidget(key, 1)}
                        className="rounded border border-hairline bg-surface px-1.5 py-0.5 text-[11px] disabled:opacity-40"
                        aria-label={`Move ${WIDGET_LABELS[key]} down`}
                      >
                        ↓
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Ordered Widgets */}
        {widgetOrder.map((key) => renderWidget(key))}

        {interfaceMode === "simple" && (
          <section className="fc-card p-5 space-y-3">
            <h2 className="text-base font-bold text-forest">Key Financial Terms</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {dict.glossary.slice(0, 4).map((g) => (
                <div key={g.key} className="fc-card-subtle p-3.5 text-xs">
                  <div className="font-bold text-forest">{g.term}</div>
                  <p className="text-stone mt-1 leading-relaxed">{g.simpleDefinition}</p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}
