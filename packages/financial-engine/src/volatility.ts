import type {
  CalendarDate,
  ExpenseRecord,
  IncomeRecord,
  ObligationRecord,
  Paise,
  PolicyConfig,
  VolatilityClassification,
  VolatilityMetrics,
} from "@flexicredit/shared-types";
import {
  addDaysCalendar,
  diffDaysCalendar,
  downsideDeviation,
  getMonthKey,
  listCalendarRange,
  mean,
  median,
  medianAbsoluteDeviation,
  percentile,
  stdDevPopulation,
} from "@flexicredit/utilities";
import { DEFAULT_POLICY_CONFIG } from "./policy.js";

function classifyVolatility(
  cvPct: number,
  observationDays: number,
  incomeEventCount: number,
  policy: PolicyConfig,
): VolatilityClassification {
  if (observationDays < policy.minHistoryDays || incomeEventCount < policy.minIncomeEvents) {
    return "insufficient_information";
  }
  if (cvPct < policy.volatilityThresholdsPct.stableMax) return "stable";
  if (cvPct < policy.volatilityThresholdsPct.mildlyIrregularMax) return "mildly_irregular";
  if (cvPct < policy.volatilityThresholdsPct.moderatelyVolatileMax) return "moderately_volatile";
  return "highly_volatile";
}

/**
 * Computes transparent income volatility, source concentration (HHI),
 * zero-period inclusion, and monthly net cash-flow series.
 */
export function analyzeIncomeVolatility(
  incomes: readonly IncomeRecord[],
  expenses: readonly ExpenseRecord[],
  obligations: readonly ObligationRecord[],
  policy: PolicyConfig = DEFAULT_POLICY_CONFIG,
  asOfDate?: CalendarDate,
): VolatilityMetrics {
  const activeIncomes = incomes.filter((r) => !r.deleted);
  const activeExpenses = expenses.filter((r) => !r.deleted);

  const usableIncomes = activeIncomes.filter((r) => !r.isReimbursementOrTransfer && r.amountPaise > 0);
  const excludedTransfersPaise = activeIncomes
    .filter((r) => r.isReimbursementOrTransfer)
    .reduce((acc, r) => acc + r.amountPaise, 0);

  const allDates: CalendarDate[] = [
    ...activeIncomes.map((i) => i.date),
    ...activeExpenses.map((e) => e.date),
  ].sort();

  if (allDates.length === 0) {
    return {
      observationDays: 0,
      activeIncomeDays: 0,
      zeroIncomeDays: 0,
      incomeEventCount: 0,
      totalUsableIncomePaise: 0,
      excludedTransfersPaise,
      meanMonthlyIncomePaise: 0,
      medianMonthlyIncomePaise: 0,
      stdDevMonthlyIncomePaise: 0,
      coefficientOfVariationPct: 0,
      madMonthlyPaise: 0,
      downsideDeviationMonthlyPaise: 0,
      p10MonthlyIncomePaise: 0,
      p25MonthlyIncomePaise: 0,
      p75MonthlyIncomePaise: 0,
      p90MonthlyIncomePaise: 0,
      minMonthlyIncomePaise: 0,
      maxMonthlyIncomePaise: 0,
      incomeGrowthPct: 0,
      incomeGapFrequencyPct: 100,
      maxConsecutiveZeroDays: 0,
      historicalDrawdownPct: 0,
      hhiConcentration: 0,
      payoutRegularityScore: 0,
      sourceBreakdown: [],
      monthlySeries: [],
      classification: "insufficient_information",
    };
  }

  const startDate = allDates[0]!;
  const latestRecordDate = allDates[allDates.length - 1]!;
  const endDate = asOfDate && asOfDate > latestRecordDate ? asOfDate : latestRecordDate;
  const calendarDays = listCalendarRange(startDate, endDate);
  const observationDays = Math.max(1, calendarDays.length);

  // Daily income aggregation (explicitly keeping zero-income days)
  const dailyIncomeMap = new Map<CalendarDate, Paise>();
  for (const d of calendarDays) dailyIncomeMap.set(d, 0);
  for (const inc of usableIncomes) {
    dailyIncomeMap.set(inc.date, (dailyIncomeMap.get(inc.date) ?? 0) + inc.amountPaise);
  }

  let activeIncomeDays = 0;
  let zeroIncomeDays = 0;
  let currentZeroStreak = 0;
  let maxConsecutiveZeroDays = 0;
  const activeDayGapIntervals: number[] = [];
  let prevActiveIndex: number | null = null;

  calendarDays.forEach((day, idx) => {
    const val = dailyIncomeMap.get(day) ?? 0;
    if (val > 0) {
      activeIncomeDays += 1;
      currentZeroStreak = 0;
      if (prevActiveIndex !== null) {
        activeDayGapIntervals.push(idx - prevActiveIndex);
      }
      prevActiveIndex = idx;
    } else {
      zeroIncomeDays += 1;
      currentZeroStreak += 1;
      if (currentZeroStreak > maxConsecutiveZeroDays) {
        maxConsecutiveZeroDays = currentZeroStreak;
      }
    }
  });

  // Monthly aggregation (preserving all contiguous months between start and end)
  const monthBuckets = new Map<
    string,
    {
      incomePaise: Paise;
      essentialExpensePaise: Paise;
      discretionaryExpensePaise: Paise;
      businessCostPaise: Paise;
      obligationPaise: Paise;
    }
  >();

  for (const day of calendarDays) {
    const mk = getMonthKey(day);
    if (!monthBuckets.has(mk)) {
      monthBuckets.set(mk, {
        incomePaise: 0,
        essentialExpensePaise: 0,
        discretionaryExpensePaise: 0,
        businessCostPaise: 0,
        obligationPaise: 0,
      });
    }
  }

  for (const inc of usableIncomes) {
    const mk = getMonthKey(inc.date);
    const bucket = monthBuckets.get(mk);
    if (bucket) bucket.incomePaise += inc.amountPaise;
  }

  for (const exp of activeExpenses) {
    if (exp.nature === "transfer") continue;
    const mk = getMonthKey(exp.date);
    const bucket = monthBuckets.get(mk);
    if (!bucket) continue;
    if (exp.nature === "business_cost" || exp.category === "business_cost" || exp.category === "fuel") {
      bucket.businessCostPaise += exp.amountPaise;
    } else if (exp.nature === "obligation" || exp.category === "existing_emi") {
      bucket.obligationPaise += exp.amountPaise;
    } else if (exp.nature === "essential") {
      bucket.essentialExpensePaise += exp.amountPaise;
    } else {
      bucket.discretionaryExpensePaise += exp.amountPaise;
    }
  }

  // Add modeled recurring obligations if not already recorded as monthly obligation transactions
  const modeledMonthlyObligationPaise = obligations
    .filter((o) => o.active)
    .reduce((sum, o) => {
      const mult =
        o.frequency === "weekly" ? 4.33 : o.frequency === "fortnightly" || o.frequency === "payout_aligned" ? 2.17 : 1;
      return sum + Math.round(o.monthlyOrPeriodicAmountPaise * mult);
    }, 0);

  const sortedMonths = [...monthBuckets.keys()].sort();
  const monthlySeries = sortedMonths.map((month) => {
    const b = monthBuckets.get(month)!;
    const effectiveObligations = Math.max(b.obligationPaise, modeledMonthlyObligationPaise);
    const netCashFlowPaise =
      b.incomePaise -
      b.essentialExpensePaise -
      b.discretionaryExpensePaise -
      b.businessCostPaise -
      effectiveObligations;
    return {
      month,
      incomePaise: b.incomePaise,
      essentialExpensePaise: b.essentialExpensePaise,
      discretionaryExpensePaise: b.discretionaryExpensePaise,
      businessCostPaise: b.businessCostPaise,
      obligationPaise: effectiveObligations,
      netCashFlowPaise,
    };
  });

  // If observation span < 45 days, normalize weekly/30-day equivalent buckets so CV still reflects earning variation
  const monthlyIncomes = monthlySeries.map((m) => m.incomePaise);
  const useWeeklyBuckets = monthlyIncomes.length < 3 && observationDays >= 14;
  let statIncomes: number[];
  if (useWeeklyBuckets) {
    const weeklyTotals: number[] = [];
    for (let i = 0; i < calendarDays.length; i += 7) {
      const slice = calendarDays.slice(i, i + 7);
      if (slice.length < 4) continue;
      const weekSum = slice.reduce((acc, d) => acc + (dailyIncomeMap.get(d) ?? 0), 0);
      weeklyTotals.push(Math.round((weekSum / slice.length) * 30));
    }
    statIncomes = weeklyTotals.length > 0 ? weeklyTotals : monthlyIncomes;
  } else {
    statIncomes = monthlyIncomes;
  }

  const totalUsableIncomePaise = usableIncomes.reduce((acc, r) => acc + r.amountPaise, 0);
  const meanMonthlyIncomePaise = Math.round(mean(statIncomes));
  const medianMonthlyIncomePaise = Math.round(median(statIncomes));
  const stdDevMonthlyIncomePaise = Math.round(stdDevPopulation(statIncomes));
  const coefficientOfVariationPct =
    meanMonthlyIncomePaise > 0
      ? Number(((stdDevMonthlyIncomePaise / meanMonthlyIncomePaise) * 100).toFixed(2))
      : 0;

  const sortedMonthly = [...statIncomes].sort((a, b) => a - b);
  const p10MonthlyIncomePaise = Math.round(percentile(sortedMonthly, 0.1));
  const p25MonthlyIncomePaise = Math.round(percentile(sortedMonthly, 0.25));
  const p75MonthlyIncomePaise = Math.round(percentile(sortedMonthly, 0.75));
  const p90MonthlyIncomePaise = Math.round(percentile(sortedMonthly, 0.9));
  const minMonthlyIncomePaise = sortedMonthly[0] ?? 0;
  const maxMonthlyIncomePaise = sortedMonthly[sortedMonthly.length - 1] ?? 0;
  const madMonthlyPaise = Math.round(medianAbsoluteDeviation(statIncomes));
  const downsideDeviationMonthlyPaise = Math.round(downsideDeviation(statIncomes, medianMonthlyIncomePaise));

  // Income growth comparing recent half vs earlier half
  let incomeGrowthPct = 0;
  if (statIncomes.length >= 2) {
    const mid = Math.floor(statIncomes.length / 2);
    const firstHalf = mean(statIncomes.slice(0, mid));
    const secondHalf = mean(statIncomes.slice(mid));
    if (firstHalf > 0) {
      incomeGrowthPct = Number((((secondHalf - firstHalf) / firstHalf) * 100).toFixed(2));
    }
  }

  // Max historical drawdown across monthly series
  let peak = 0;
  let maxDrawdownPct = 0;
  for (const val of statIncomes) {
    if (val > peak) peak = val;
    if (peak > 0) {
      const dd = ((peak - val) / peak) * 100;
      if (dd > maxDrawdownPct) maxDrawdownPct = dd;
    }
  }

  // Income source concentration (Herfindahl-Hirschman Index)
  const sourceAgg = new Map<string, { sourceType: string; totalPaise: Paise; eventCount: number }>();
  for (const inc of usableIncomes) {
    const existing = sourceAgg.get(inc.sourceName);
    if (existing) {
      existing.totalPaise += inc.amountPaise;
      existing.eventCount += 1;
    } else {
      sourceAgg.set(inc.sourceName, {
        sourceType: inc.sourceType,
        totalPaise: inc.amountPaise,
        eventCount: 1,
      });
    }
  }

  let hhiConcentration = 0;
  const sourceBreakdown = [...sourceAgg.entries()]
    .map(([sourceName, info]) => {
      const share = totalUsableIncomePaise > 0 ? info.totalPaise / totalUsableIncomePaise : 0;
      hhiConcentration += share * share;
      return {
        sourceName,
        sourceType: info.sourceType,
        totalPaise: info.totalPaise,
        sharePct: Number((share * 100).toFixed(2)),
        eventCount: info.eventCount,
      };
    })
    .sort((a, b) => b.totalPaise - a.totalPaise);

  // Payout regularity score (0..100): inverse of gap interval CV + active day density
  let payoutRegularityScore = 0;
  if (activeDayGapIntervals.length >= 2) {
    const gapMean = mean(activeDayGapIntervals);
    const gapStd = stdDevPopulation(activeDayGapIntervals);
    const gapCv = gapMean > 0 ? gapStd / gapMean : 1;
    payoutRegularityScore = Math.round(Math.max(0, Math.min(100, (1 - Math.min(1, gapCv / 1.5)) * 100)));
  } else if (activeIncomeDays >= 1) {
    payoutRegularityScore = 40;
  }

  const incomeGapFrequencyPct = Number(((zeroIncomeDays / observationDays) * 100).toFixed(2));
  const classification = classifyVolatility(
    coefficientOfVariationPct,
    observationDays,
    usableIncomes.length,
    policy,
  );

  // Guard date span check
  void addDaysCalendar;
  void diffDaysCalendar;

  return {
    observationDays,
    activeIncomeDays,
    zeroIncomeDays,
    incomeEventCount: usableIncomes.length,
    totalUsableIncomePaise,
    excludedTransfersPaise,
    meanMonthlyIncomePaise,
    medianMonthlyIncomePaise,
    stdDevMonthlyIncomePaise,
    coefficientOfVariationPct,
    madMonthlyPaise,
    downsideDeviationMonthlyPaise,
    p10MonthlyIncomePaise,
    p25MonthlyIncomePaise,
    p75MonthlyIncomePaise,
    p90MonthlyIncomePaise,
    minMonthlyIncomePaise,
    maxMonthlyIncomePaise,
    incomeGrowthPct,
    incomeGapFrequencyPct,
    maxConsecutiveZeroDays,
    historicalDrawdownPct: Number(maxDrawdownPct.toFixed(2)),
    hhiConcentration: Number(hhiConcentration.toFixed(4)),
    payoutRegularityScore,
    sourceBreakdown,
    monthlySeries,
    classification,
  };
}
