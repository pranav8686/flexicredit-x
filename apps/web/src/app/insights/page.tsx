"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BarChart3,
  ChevronDown,
  ChevronUp,
  FileText,
  FlaskConical,
  FolderLock,
  Sparkles,
  Trash2,
  TrendingUp,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { VaultDocumentRecord } from "@flexicredit/shared-types";
import { forecastCashFlow, type ForecastHorizonDays } from "@flexicredit/forecasting-engine";
import { runMonteCarloSimulation } from "@flexicredit/simulation-engine";
import { formatINR, getTodayIST } from "@flexicredit/utilities";
import { useFlexiStore } from "@/context/FlexiStoreContext";
import { AppShell } from "@/components/AppShell";

export default function InsightsPage() {
  const {
    state,
    assessment,
    briefDaily,
    briefWeekly,
    briefMonthly,
    stressRadarAlerts,
    wrappedMonthly,
    wrappedAnnual,
    resolvedPalette,
    addVaultDocument,
    deleteVaultDocument,
  } = useFlexiStore();
  const [briefTab, setBriefTab] = useState<"daily" | "weekly" | "monthly">("weekly");
  const [wrappedPeriod, setWrappedPeriod] = useState<"monthly" | "annual">("monthly");
  const [vaultFolder, setVaultFolder] = useState<"all" | VaultDocumentRecord["folder"]>("all");
  const [vaultSearch, setVaultSearch] = useState("");
  const [horizon, setHorizon] = useState<ForecastHorizonDays>(30);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [mcIterations, setMcIterations] = useState<1000 | 5000>(1000);

  const activeWrapped = wrappedPeriod === "annual" ? wrappedAnnual : wrappedMonthly;

  useEffect(() => {
    if (typeof window === "undefined") return;
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t === "wrapped" || t === "vault") {
      document.getElementById(`fc-section-${t}`)?.scrollIntoView({ behavior: "smooth" });
    }
  }, []);

  const activeBrief = briefTab === "daily" ? briefDaily : briefTab === "weekly" ? briefWeekly : briefMonthly;

  const forecast = useMemo(
    () => forecastCashFlow(state.incomes, state.expenses, state.profile.currentLiquidBalancePaise, horizon),
    [state.incomes, state.expenses, state.profile.currentLiquidBalancePaise, horizon],
  );

  const mcResult = useMemo(() => {
    if (!showAdvanced) return null;
    return runMonteCarloSimulation(state.profile, state.incomes, state.expenses, state.obligations, {
      seed: 2026,
      iterations: mcIterations,
      horizonDays: 90,
      blockSizeDays: 7,
      payoutDelayProbability: 0.15,
      maxPayoutDelayDays: 3,
      expenseShockProbabilityPerMonth: 0.25,
      expenseShockMeanPaise: 200_000,
      proposedInstallmentPaise: Math.round(assessment.timelineVerifiedInstallmentPaise / 2),
      installmentFrequency: "fortnightly",
      repaymentDayOffset: 5,
      minimumLiquidityBufferPaise: assessment.requiredEmergencyBufferPaise,
    });
  }, [showAdvanced, mcIterations, state, assessment]);

  const monthlyChart = useMemo(
    () =>
      assessment.volatility.monthlySeries.slice(-6).map((m) => ({
        month: m.month,
        income: Math.round(m.incomePaise / 100),
        essential: Math.round(m.essentialExpensePaise / 100),
      })),
    [assessment.volatility.monthlySeries],
  );

  const forecastChart = useMemo(
    () =>
      forecast.points.slice(0, 60).map((p) => ({
        day: p.date.slice(5),
        expected: Math.round(p.projectedCumulativeLiquidityPaise / 100),
        optimistic: Math.round((p.projectedCumulativeLiquidityPaise + p.optimisticNetPaise - p.expectedNetPaise) / 100),
        conservative: Math.round((p.projectedCumulativeLiquidityPaise + p.conservativeNetPaise - p.expectedNetPaise) / 100),
      })),
    [forecast.points],
  );

  const healthDimensions = [
    {
      label: "Income stability",
      value: `${assessment.volatility.coefficientOfVariationPct.toFixed(1)}% CV`,
      detail: assessment.volatility.classification.replace(/_/g, " "),
    },
    {
      label: "Expense coverage",
      value: formatINR(assessment.monthlyEssentialExpensesPaise),
      detail: "Protected monthly household essentials",
    },
    {
      label: "Emergency reserves",
      value: `${assessment.emergencyCoverageDays} days`,
      detail: `Target: 14 days (${formatINR(assessment.requiredEmergencyBufferPaise)})`,
    },
    {
      label: "Available liquidity",
      value: formatINR(assessment.availableLiquidityPaise),
      detail: "Accessible synthetic cash + reserve",
    },
    {
      label: "Existing obligations",
      value: formatINR(assessment.monthlyExistingObligationsPaise),
      detail: "Monthly recurring commitments",
    },
    {
      label: "Payout concentration",
      value: `${assessment.volatility.hhiConcentration.toFixed(2)} HHI`,
      detail: `${assessment.volatility.sourceBreakdown.length} active income source(s)`,
    },
    {
      label: "Data completeness",
      value: `${assessment.dataQuality.completenessPct}%`,
      detail: `${assessment.dataQuality.observationDays} observation days`,
    },
  ];

  return (
    <AppShell
      title="Insights"
      contextualAction={{ label: "Financial Reports", href: "/reports" }}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-heading text-2xl font-bold text-forest">Personal Financial Health & Briefings</h1>
            <p className="text-xs text-stone">
              Transparent cash-flow dimensions — never collapsed into an opaque credit score
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/copilot" className="rounded-xl border border-hairline bg-white px-3.5 py-2 text-xs font-semibold text-forest hover:bg-ivory">
              Ask Flexi AI
            </Link>
            <Link href="/reports" className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-3.5 py-2 text-xs font-semibold text-white">
              <FileText className="h-3.5 w-3.5" />
              <span>Export Reports</span>
            </Link>
          </div>
        </div>

        {/* Flexi Brief */}
        <section className="fc-card p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-forest flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-sand" />
              <span>Flexi Brief</span>
            </h2>
            <div className="inline-flex rounded-xl border border-hairline bg-ivory p-1 text-xs">
              {(["daily", "weekly", "monthly"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setBriefTab(p)}
                  className={`rounded-lg px-3 py-1 font-semibold capitalize ${
                    briefTab === p ? "bg-forest text-white" : "text-stone"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4 text-xs">
            <div className="fc-card-subtle p-3.5">
              <div className="text-stone">Income ({activeBrief.windowStart} → {activeBrief.windowEnd})</div>
              <div className="text-lg font-bold text-[#1B5E42] tabular-nums mt-1">{formatINR(activeBrief.incomeReceivedPaise)}</div>
            </div>
            <div className="fc-card-subtle p-3.5">
              <div className="text-stone">Expenses recorded</div>
              <div className="text-lg font-bold text-ink tabular-nums mt-1">{formatINR(activeBrief.expensesRecordedPaise)}</div>
            </div>
            <div className="fc-card-subtle p-3.5">
              <div className="text-stone">Savings spaces total</div>
              <div className="text-lg font-bold text-forest tabular-nums mt-1">{formatINR(activeBrief.savingsTotalPaise)}</div>
            </div>
          </div>

          <ul className="space-y-1.5 text-xs text-ink list-disc pl-4">
            {activeBrief.highlights.map((h, i) => <li key={i}>{h}</li>)}
          </ul>
          {activeBrief.stressNotice && (
            <div className="rounded-xl bg-[#FDF4E2] border border-[#EED39B] p-3 text-xs text-[#8F5A00]">
              {activeBrief.stressNotice}
            </div>
          )}
        </section>

        {/* 7 Financial Health Dimensions */}
        <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {healthDimensions.map((d) => (
            <div key={d.label} className="fc-card p-4 space-y-1">
              <div className="text-xs text-stone">{d.label}</div>
              <div className="text-lg font-bold text-forest tabular-nums">{d.value}</div>
              <div className="text-[11px] text-stone capitalize">{d.detail}</div>
            </div>
          ))}
        </section>

        {/* Cash-Flow History & Forecast Timeline */}
        <section className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 fc-card p-5 space-y-3">
            <h2 className="text-sm font-bold text-forest flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-jade" />
              <span>Income vs Essential Spending (6 Months)</span>
            </h2>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E1E3DD" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: number) => `₹${v.toLocaleString("en-IN")}`} />
                  <Bar dataKey="income" name="Income" fill={resolvedPalette.chartPrimary} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="essential" name="Essentials" fill={resolvedPalette.chartExpense} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-6 fc-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-forest flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-jade" />
                <span>Projected Cash-Flow Timeline</span>
              </h2>
              <div className="flex gap-1 text-xs">
                {([7, 30, 90] as const).map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => setHorizon(h)}
                    className={`rounded-lg px-2 py-1 font-semibold ${horizon === h ? "bg-forest text-white" : "bg-ivory text-stone"}`}
                  >
                    {h}d
                  </button>
                ))}
              </div>
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={forecastChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E1E3DD" />
                  <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: number) => `₹${v.toLocaleString("en-IN")}`} />
                  <Area type="monotone" dataKey="optimistic" name="Upper range" stroke={resolvedPalette.chartSecondary} fill={resolvedPalette.chartBand} fillOpacity={0.55} />
                  <Area type="monotone" dataKey="expected" name="Expected liquidity" stroke={resolvedPalette.chartPrimary} fill={resolvedPalette.chartBandInner} fillOpacity={0.35} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        {/* FLEXI RADAR & FLEXI WRAPPED */}
        <section id="fc-section-wrapped" className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 fc-card p-5 space-y-3 text-xs">
            <h2 className="text-sm font-bold text-forest flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-jade" />
              <span>Flexi Radar — Early-Warning Timeline</span>
            </h2>
            {stressRadarAlerts.length === 0 ? (
              <p className="text-stone">No projected liquidity warnings in the active horizon.</p>
            ) : (
              <div className="space-y-2">
                {stressRadarAlerts.map((a) => (
                  <div key={a.id} className="fc-card-subtle p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-forest">{a.title}</span>
                      <span className="font-mono text-[10px] text-stone">{a.date}</span>
                    </div>
                    <p className="text-stone leading-relaxed">{a.explanation}</p>
                    <Link href="/plan?tab=recovery" className="inline-flex font-semibold text-jade hover:underline">
                      Open Recovery Scenario →
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-6 fc-card p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-forest flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-jade" />
                <span>Flexi Wrapped — {activeWrapped.periodLabel} Review</span>
              </h2>
              <div className="inline-flex rounded-lg border border-hairline bg-ivory p-0.5">
                {(["monthly", "annual"] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setWrappedPeriod(p)}
                    className={`rounded px-2.5 py-1 font-semibold capitalize ${wrappedPeriod === p ? "bg-forest text-white" : "text-stone"}`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
            <div className="rounded-2xl bg-forest p-4 text-white grid grid-cols-3 gap-3">
              <div><div className="text-[11px] text-white/75">Recorded Income</div><div className="font-bold text-sm tabular-nums">{formatINR(activeWrapped.totalIncomePaise)}</div></div>
              <div><div className="text-[11px] text-white/75">Recorded Expenses</div><div className="font-bold text-sm tabular-nums">{formatINR(activeWrapped.totalExpensesPaise)}</div></div>
              <div><div className="text-[11px] text-white/75">Top Category</div><div className="font-bold text-sm capitalize">{activeWrapped.topExpenseCategory.replace(/_/g, " ")}</div></div>
            </div>
            <ul className="list-disc pl-4 space-y-1 text-stone">
              {activeWrapped.milestones.map((m, i) => <li key={i}>{m}</li>)}
            </ul>
            <p className="text-[11px] text-stone">{activeWrapped.resilienceDeltaNote}</p>
          </div>
        </section>

        {/* FLEXI VAULT & FLEXI PASSPORT */}
        <section id="fc-section-vault" className="fc-card p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-forest flex items-center gap-2">
                <FolderLock className="h-4 w-4 text-jade" />
                <span>Flexi Vault & Flexi Passport Document Center</span>
              </h2>
              <p className="text-stone">Searchable synthetic documents, reports, and receipts. Never upload real Aadhaar, PAN, or live bank records.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  void addVaultDocument({
                    title: `Flexi Passport Snapshot (${getTodayIST()})`,
                    folder: "reports",
                    tags: ["passport", "synthetic"],
                    createdAtDate: getTodayIST(),
                    amountPaise: assessment.hypotheticalAffordablePrincipalPaise,
                    summaryText: `Income stability: ${assessment.volatility.classification}; simulated ceiling: ${formatINR(assessment.timelineVerifiedInstallmentPaise)}/mo.`,
                    format: "pdf",
                  })
                }
                className="rounded-xl border border-hairline bg-ivory px-3 py-2 font-semibold text-forest hover:border-jade"
              >
                + Save Snapshot to Vault
              </button>
              <Link href="/reports" className="rounded-xl bg-forest px-3.5 py-2 font-semibold text-white">
                Generate Flexi Passport PDF →
              </Link>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex flex-wrap gap-1.5">
              {(["all", "statements", "reports", "invoices", "receipts", "budgets"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setVaultFolder(f)}
                  className={`rounded-lg px-2.5 py-1 font-semibold capitalize border ${
                    vaultFolder === f ? "bg-forest text-white border-forest" : "bg-ivory text-stone border-hairline"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            <input
              value={vaultSearch}
              onChange={(e) => setVaultSearch(e.target.value)}
              placeholder="Search Vault tags or title..."
              className="rounded-xl border border-hairline bg-ivory px-3 py-1.5 w-48 sm:w-64"
            />
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {state.vaultDocuments
              .filter((d) => vaultFolder === "all" || d.folder === vaultFolder)
              .filter((d) => {
                const q = vaultSearch.trim().toLowerCase();
                return !q || d.title.toLowerCase().includes(q) || d.tags.some((t) => t.toLowerCase().includes(q));
              })
              .map((docItem) => (
                <div key={docItem.id} className="fc-card-subtle p-3.5 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-bold text-forest">{docItem.title}</span>
                    <button type="button" onClick={() => void deleteVaultDocument(docItem.id)} aria-label="Remove Vault doc" className="text-stone hover:text-[#9B3434]">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="text-[11px] text-stone uppercase">{docItem.folder} · {docItem.format} · {docItem.createdAtDate}</div>
                  <p className="text-stone">{docItem.summaryText}</p>
                </div>
              ))}
          </div>
        </section>

        {/* Expandable Advanced Statistical & Explainability Analysis */}
        <section className="fc-card p-5 space-y-4">
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="w-full flex items-center justify-between text-sm font-bold text-forest"
          >
            <span className="flex items-center gap-2">
              <FlaskConical className="h-4 w-4 text-jade" />
              <span>Advanced Analysis (Monte Carlo Simulation, Forecast Validation & Calculation Waterfall)</span>
            </span>
            {showAdvanced ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>

          {showAdvanced && (
            <div className="space-y-6 pt-3 border-t border-hairline">
              {mcResult && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-forest">Seeded Block-Bootstrap Monte Carlo ({mcIterations} paths, seed {mcResult.seed})</span>
                    <div className="flex gap-1.5">
                      {([1000, 5000] as const).map((n) => (
                        <button key={n} type="button" onClick={() => setMcIterations(n)} className={`rounded-lg px-2.5 py-1 border font-semibold ${mcIterations === n ? "bg-forest text-white border-forest" : "bg-ivory border-hairline"}`}>
                          {n} paths
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-4 gap-3 text-xs">
                    <div className="fc-card-subtle p-3"><div className="text-stone">Shortfall path frequency</div><div className="font-bold text-forest tabular-nums">{mcResult.shortfallPathFrequencyPct}%</div></div>
                    <div className="fc-card-subtle p-3"><div className="text-stone">Buffer breach frequency</div><div className="font-bold text-[#8F5A00] tabular-nums">{mcResult.bufferBreachPathFrequencyPct}%</div></div>
                    <div className="fc-card-subtle p-3"><div className="text-stone">P50 ending balance</div><div className="font-bold text-[#1B5E42] tabular-nums">{formatINR(mcResult.p50EndingBalancePaise)}</div></div>
                    <div className="fc-card-subtle p-3"><div className="text-stone">Forecast 7d MAE</div><div className="font-bold text-forest tabular-nums">{formatINR(forecast.validation.baselineMaePaise)}</div></div>
                  </div>
                  <p className="text-[11px] text-stone">{mcResult.disclaimer}</p>
                </div>
              )}

              <div className="space-y-2 text-xs">
                <div className="font-bold text-forest">Calculation Waterfall & Counterfactuals</div>
                {assessment.waterfall.map((w) => (
                  <div key={w.key} className="flex justify-between rounded-lg bg-ivory px-3 py-2">
                    <span>{w.label}</span>
                    <span className="font-bold tabular-nums">{formatINR(w.runningTotalPaise)}</span>
                  </div>
                ))}
                {assessment.counterfactuals.map((c) => (
                  <p key={c.id} className="text-stone pt-1">• {c.plainLanguage}</p>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
