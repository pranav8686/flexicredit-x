"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Compass,
  HelpCircle,
  Lock,
  PiggyBank,
  ShieldCheck,
  Smartphone,
  TrendingUp,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CURATED_DEMO_SPECS, generateBundleFromSpec } from "@flexicredit/dataset-factory";
import { computeAffordabilityAssessment } from "@flexicredit/financial-engine";
import { runThreeScenarioSuite } from "@flexicredit/simulation-engine";
import { resolveThemePalette, THEME_LIST } from "@flexicredit/design-tokens";
import type { ThemeId } from "@flexicredit/shared-types";
import { AnimatedCounter, TiltGlassCard } from "@/components/SignatureMotion";
import { IncomeSmoothingDiagram } from "@/components/IncomeSmoothingDiagram";
import { formatINR } from "@flexicredit/utilities";
import { FlexiLogo } from "@/components/FlexiLogo";
import { StressStatusBadge } from "@/components/StatusBadge";

export default function LandingPage() {
  const [selectedSampleId, setSelectedSampleId] = useState("curated_volatile_delivery");
  const [tourPrincipalRupees, setTourPrincipalRupees] = useState(25000);
  const [tourCadence, setTourCadence] = useState<"weekly" | "fortnightly" | "monthly">("fortnightly");
  const [heroThemeId, setHeroThemeId] = useState<ThemeId>("nordic-emerald");
  const heroPalette = resolveThemePalette(heroThemeId, "light", false);

  const previewData = useMemo(() => {
    const spec = CURATED_DEMO_SPECS.find((s) => s.id === selectedSampleId) ?? CURATED_DEMO_SPECS[0]!;
    const bundle = generateBundleFromSpec(spec);
    const assessment = computeAffordabilityAssessment(bundle);
    const scenarios = runThreeScenarioSuite(
      bundle.profile,
      bundle.incomes,
      bundle.expenses,
      bundle.obligations,
      {
        proposedLoanPrincipalPaise: tourPrincipalRupees * 100,
        annualInterestBps: 1400,
        durationMonths: 12,
        installmentFrequency: tourCadence,
        repaymentDayOffset: tourCadence === "weekly" ? 1 : 5,
        minimumLiquidityBufferPaise: assessment.requiredEmergencyBufferPaise,
        horizonDays: 60,
      },
    );

    const chart = scenarios.expected.timeline
      .filter((_, idx) => idx % 3 === 0)
      .map((pt, idx) => ({
        day: `Day ${pt.dayIndex + 1}`,
        expected: Math.round(pt.closingBalancePaise / 100),
        adverse: Math.round((scenarios.adverse.timeline[idx * 3]?.closingBalancePaise ?? 0) / 100),
      }));

    return { spec, bundle, assessment, scenarios, chart };
  }, [selectedSampleId, tourPrincipalRupees, tourCadence]);

  const faqs = [
    {
      q: "Who is FlexiCredit built for?",
      a: "FlexiCredit is designed for delivery partners, drivers, freelancers, small business owners, daily-wage earners, and salaried professionals with variable income who want clear cash-flow planning.",
    },
    {
      q: "Is FlexiCredit a bank or loan provider?",
      a: "No. FlexiCredit is a simulated financial planning and affordability assessment platform using synthetic financial data. It does not issue loans, credit approvals, or regulated Account Aggregator connections.",
    },
    {
      q: "Why look beyond average monthly income?",
      a: "Averages hide slow weeks, unpaid off-days, and payout delays. FlexiCredit separates work expenses from usable earnings and simulates day-by-day liquidity before estimating sustainable repayment capacity.",
    },
    {
      q: "Can I use the same account across web and Android?",
      a: "Yes. Sign in with Google, mobile number, or email on either platform to keep your transactions, budgets, goals, and saved plans synchronized in real time.",
    },
  ];

  return (
    <div className="min-h-screen bg-ivory text-ink">
      {/* Minimal Header */}
      <header className="sticky top-0 z-30 border-b border-hairline bg-ivory/95 backdrop-blur">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <FlexiLogo />
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-stone">
            <a href="#how-it-works" className="hover:text-forest transition-colors">How it works</a>
            <a href="#capabilities" className="hover:text-forest transition-colors">Capabilities</a>
            <a href="#product-tour" className="hover:text-forest transition-colors">Product tour</a>
            <a href="#security" className="hover:text-forest transition-colors">Privacy & security</a>
            <Link href="/help" className="hover:text-forest transition-colors">Help</Link>
          </nav>
          <div className="flex items-center gap-3">
            <Link
              href="/auth"
              className="hidden sm:inline-flex rounded-xl border border-hairline bg-white px-4 py-2 text-xs font-semibold text-forest hover:bg-sage-soft"
            >
              Sign in
            </Link>
            <Link
              href="/auth"
              className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-4 py-2 text-xs font-semibold text-white hover:bg-forest-hover"
            >
              <span>Get started</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Editorial Hero */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-16 lg:pt-20 lg:pb-24">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-hairline bg-white px-3.5 py-1.5 text-xs font-semibold text-jade">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Cash-flow clarity for irregular income</span>
            </div>

            <h1 className="font-heading text-4xl sm:text-5xl font-bold tracking-tight text-forest leading-[1.12]">
              Money, made more predictable.
            </h1>

            <p className="text-base sm:text-lg text-stone leading-relaxed max-w-lg">
              Understand your income, prepare for uncertain months and make more informed financial plans.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/auth"
                className="inline-flex items-center gap-2 rounded-xl bg-forest px-6 py-3.5 text-sm font-semibold text-white hover:bg-forest-hover shadow-sm"
              >
                <span>Get started</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#product-tour"
                className="inline-flex items-center gap-2 rounded-xl border border-hairline bg-white px-6 py-3.5 text-sm font-semibold text-forest hover:bg-sage-soft"
              >
                <span>Explore FlexiCredit</span>
              </a>
            </div>

            <p className="text-xs text-stone pt-2">
              Simulated financial planning platform using synthetic data. Available in English, हिन्दी, and मराठी across Web and Android.
            </p>
          </div>

          {/* Product Preview Card */}
          <div className="lg:col-span-6">
            <div className="fc-card p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-hairline pb-4">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-stone">
                    Sample Fictional Profile
                  </div>
                  <div className="text-base font-bold text-forest">{previewData.spec.displayName}</div>
                </div>
                <StressStatusBadge
                  status={previewData.assessment.stressClassification}
                  label={
                    previewData.assessment.stressClassification === "no_projected_issue"
                      ? "Comfortable buffer"
                      : "Simulated stress check"
                  }
                />
              </div>

              <TiltGlassCard
                className="rounded-2xl text-white p-5 space-y-1 transition-colors border border-white/15 shadow-lg"
                style={{
                  background: `linear-gradient(135deg, ${heroPalette.primary} 0%, ${heroPalette.primaryHover} 100%)`,
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-white/80">
                  <span>Available synthetic cash balance</span>
                  <span className="font-semibold text-white">{heroPalette.name}</span>
                </div>
                <div className="text-2xl font-bold tabular-nums">
                  <AnimatedCounter valuePaise={previewData.assessment.availableLiquidityPaise} formatter={formatINR} />
                </div>
                <div className="text-xs text-white/80 pt-1">
                  {previewData.assessment.requiredEmergencyBufferPaise > 0
                    ? `Covers ~${previewData.assessment.emergencyCoverageDays} days of essential living & work costs`
                    : "Synthetic preview workspace · Log expenses to compute buffer days"}
                </div>
                <div className="pt-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] text-white/75 mr-1">Preview theme:</span>
                  {THEME_LIST.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      title={t.name}
                      aria-label={`Preview theme ${t.name}`}
                      onClick={() => setHeroThemeId(t.id)}
                      className={`h-4 w-4 rounded-full border ${
                        heroThemeId === t.id ? "ring-2 ring-white border-white" : "border-white/40"
                      }`}
                      style={{ backgroundColor: t.light.primary }}
                    />
                  ))}
                </div>
              </TiltGlassCard>

              <div className="grid grid-cols-3 gap-3 text-xs">
                <div className="fc-card-subtle p-3">
                  <div className="text-stone">Conservative / mo</div>
                  <div className="text-sm font-bold text-forest tabular-nums mt-0.5">
                    {formatINR(previewData.assessment.conservativeMonthlyIncomePaise)}
                  </div>
                </div>
                <div className="fc-card-subtle p-3">
                  <div className="text-stone">Essentials / mo</div>
                  <div className="text-sm font-bold text-ink tabular-nums mt-0.5">
                    {formatINR(previewData.assessment.monthlyEssentialExpensesPaise)}
                  </div>
                </div>
                <div className="fc-card-subtle p-3">
                  <div className="text-stone">Safe capacity</div>
                  <div className="text-sm font-bold text-jade tabular-nums mt-0.5">
                    {formatINR(previewData.assessment.timelineVerifiedInstallmentPaise)}/mo
                  </div>
                </div>
              </div>

              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={previewData.chart}>
                    <CartesianGrid strokeDasharray="3 3" stroke={heroPalette.border} />
                    <XAxis dataKey="day" tick={{ fontSize: 11, fill: heroPalette.mutedText }} />
                    <YAxis tick={{ fontSize: 11, fill: heroPalette.mutedText }} />
                    <Tooltip formatter={(v: number) => `₹${valFormat(v)}`} />
                    <Area type="monotone" dataKey="expected" name="Expected" stroke={heroPalette.chartPrimary} fill={heroPalette.chartBand} fillOpacity={0.55} />
                    <Area type="monotone" dataKey="adverse" name="Adverse" stroke="#9B3434" fill="#FCEBEB" fillOpacity={0.5} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits & How It Works */}
      <section id="how-it-works" className="bg-white border-y border-hairline py-16">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl">
            <span className="text-xs font-semibold uppercase tracking-wider text-jade">Built for variable earners</span>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-forest mt-2">
              Plan around real payout rhythms, not fixed-salary assumptions
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                title: "1. Understand your true baseline",
                desc: "Separate fuel and business costs from household expenses, account for zero-earning days, and inspect how steady or variable your payouts are.",
              },
              {
                title: "2. Budget & protect essentials first",
                desc: "Build weekly, monthly, or conservative adaptive budgets and virtual savings spaces before estimating any discretionary surplus.",
              },
              {
                title: "3. Stress-test before committing",
                desc: "Compare optimistic, expected, and adverse weeks alongside weekly, fortnightly, or payout-aligned schedules in FlexiTwin.",
              },
            ].map((step) => (
              <div key={step.title} className="fc-card-subtle p-6 space-y-2">
                <h3 className="text-base font-bold text-forest">{step.title}</h3>
                <p className="text-sm text-stone leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>

          <IncomeSmoothingDiagram />
        </div>
      </section>

      {/* Capabilities */}
      <section id="capabilities" className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">
        <div className="max-w-2xl">
          <span className="text-xs font-semibold uppercase tracking-wider text-jade">Capabilities</span>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-forest mt-1">
            Everything needed for calmer cash-flow decisions
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            { icon: TrendingUp, title: "Income & Expense Intelligence", desc: "Track multi-source payouts, spot gaps early, and get daily, weekly, and monthly Flexi Briefs." },
            { icon: PiggyBank, title: "Adaptive Budgeting & Goals", desc: "Conservative budget suggestions and dedicated virtual savings spaces for emergencies or equipment." },
            { icon: Compass, title: "Adaptive Repayment Planning", desc: "Explore weekly, fortnightly, monthly, and payout-aligned schedules with transparent trade-offs." },
            { icon: BarChart3, title: "Explainable Insights & Twin", desc: "See every step behind your numbers, test missed workdays in FlexiTwin, and export clean PDF reports." },
          ].map((c) => {
            const Icon = c.icon;
            return (
              <div key={c.title} className="fc-card p-5 space-y-3">
                <Icon className="h-5 w-5 text-jade" />
                <h3 className="text-sm font-bold text-forest">{c.title}</h3>
                <p className="text-xs text-stone leading-relaxed">{c.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Public Product Tour (Explicitly Fictional Examples) */}
      <section id="product-tour" className="bg-white border-y border-hairline py-16">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-jade">Interactive Product Tour</span>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold text-forest mt-1">
                Explore fictional cash-flow scenarios
              </h2>
            </div>
            <Link href="/dashboard" className="text-sm font-semibold text-jade hover:underline">
              Open workspace →
            </Link>
          </div>

          <div className="fc-card p-6 grid lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 space-y-5">
              <div>
                <label className="block text-xs font-semibold text-forest mb-1.5">Fictional Worker Example</label>
                <select
                  value={selectedSampleId}
                  onChange={(e) => setSelectedSampleId(e.target.value)}
                  className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2.5 text-sm font-medium"
                >
                  {CURATED_DEMO_SPECS.map((s) => (
                    <option key={s.id} value={s.id}>{s.label}</option>
                  ))}
                </select>
                <p className="text-xs text-stone mt-1.5">{previewData.spec.subtitle}</p>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-forest mb-1.5">
                  <span>Hypothetical Plan Amount</span>
                  <span className="tabular-nums">{formatINR(tourPrincipalRupees * 100)}</span>
                </div>
                <input
                  type="range"
                  min={5000}
                  max={60000}
                  step={2500}
                  value={tourPrincipalRupees}
                  onChange={(e) => setTourPrincipalRupees(Number(e.target.value))}
                  className="w-full accent-forest"
                />
              </div>

              <div>
                <span className="block text-xs font-semibold text-forest mb-2">Simulated Cadence</span>
                <div className="grid grid-cols-3 gap-2">
                  {(["weekly", "fortnightly", "monthly"] as const).map((cad) => (
                    <button
                      key={cad}
                      type="button"
                      onClick={() => setTourCadence(cad)}
                      className={`rounded-xl border py-2 text-xs font-semibold capitalize ${
                        tourCadence === cad ? "bg-forest text-white border-forest" : "bg-white border-hairline text-ink"
                      }`}
                    >
                      {cad}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 grid sm:grid-cols-3 gap-4">
              {[
                { title: "Optimistic", res: previewData.scenarios.optimistic },
                { title: "Expected", res: previewData.scenarios.expected },
                { title: "Adverse", res: previewData.scenarios.adverse },
              ].map((item) => (
                <div key={item.title} className="fc-card-subtle p-4 flex flex-col justify-between">
                  <div>
                    <div className="text-xs font-bold uppercase text-stone">{item.title}</div>
                    <div className="text-xl font-bold text-forest mt-2 tabular-nums">
                      {formatINR(item.res.installmentAmountPaise)}
                    </div>
                    <div className="text-[11px] text-stone">per {tourCadence} cycle</div>
                  </div>
                  <div className="mt-4 pt-3 border-t border-hairline space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-stone">Min balance</span>
                      <span className="font-semibold tabular-nums">{formatINR(item.res.minimumBalancePaise)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone">Shortfall days</span>
                      <span className="font-semibold tabular-nums">{item.res.shortfallDays}d</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Privacy, Security & Mobile */}
      <section id="security" className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16 grid lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-jade">Privacy & Security</span>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-forest">
            Your data stays scoped to your account
          </h2>
          <p className="text-sm text-stone leading-relaxed">
            FlexiCredit enforces strict per-user Firestore access rules, supports multi-provider account linking under a single identity, never requests banking passwords or Aadhaar/PAN numbers, and lets you export or delete your synthetic records anytime.
          </p>
          <div className="flex flex-wrap gap-3 text-xs font-medium text-forest">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-hairline px-3 py-1.5">
              <Lock className="h-3.5 w-3.5 text-jade" /> Encrypted cloud sync
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-hairline px-3 py-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-jade" /> Simulated data only
            </span>
          </div>
        </div>

        <div className="lg:col-span-5 fc-card p-6 space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-jade">
            <Smartphone className="h-4 w-4" />
            <span>Web & Android Companion</span>
          </div>
          <h3 className="text-base font-bold text-forest">Built for mobile and desktop alike</h3>
          <p className="text-xs text-stone leading-relaxed">
            Record earnings on your phone and review deeper projections on desktop. All transactions, budgets, savings goals, and alerts synchronize across your devices.
          </p>
          <Link href="/auth" className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest hover:underline pt-1">
            <span>Sign in or create an account</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* FAQ & Help */}
      <section className="bg-white border-t border-hairline py-16">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-10">
          <div className="lg:col-span-8 space-y-4">
            <h2 className="font-heading text-2xl font-bold text-forest flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-jade" />
              <span>Frequently asked questions</span>
            </h2>
            <div className="space-y-3">
              {faqs.map((f) => (
                <details key={f.q} className="fc-card-subtle p-4">
                  <summary className="font-semibold text-sm text-forest cursor-pointer">{f.q}</summary>
                  <p className="text-xs text-stone mt-2 leading-relaxed">{f.a}</p>
                </details>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 fc-card-subtle p-6 space-y-4 h-fit">
            <h3 className="text-base font-bold text-forest">Need help?</h3>
            <p className="text-xs text-stone leading-relaxed">
              Browse step-by-step guides on volatility, budgeting, account linking, or send product feedback.
            </p>
            <Link
              href="/help"
              className="w-full rounded-xl bg-forest py-2.5 text-xs font-semibold text-white hover:bg-forest-hover inline-flex items-center justify-center"
            >
              Visit Help Center
            </Link>
          </div>
        </div>
      </section>

      {/* Legal Footer */}
      <footer className="bg-forest text-white py-10">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between gap-6">
          <div className="space-y-2 max-w-md">
            <FlexiLogo light />
            <p className="text-xs text-sage leading-relaxed">
              Money, made more predictable. Simulated cash-flow planning and affordability assessment platform using synthetic financial information. Not a lending institution or credit bureau.
            </p>
          </div>
          <div className="flex flex-wrap gap-6 text-xs text-sage">
            <Link href="/help" className="hover:text-white">Help Center</Link>
            <Link href="/legal/privacy" className="hover:text-white">Privacy Policy</Link>
            <Link href="/legal/terms" className="hover:text-white">Terms of Use</Link>
            <Link href="/admin" className="hover:text-white/80">Administration</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function valFormat(v: number): string {
  return v.toLocaleString("en-IN");
}
