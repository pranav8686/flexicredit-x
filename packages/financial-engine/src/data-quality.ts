import type {
  DataQualityReport,
  ExpenseRecord,
  IncomeRecord,
  PolicyConfig,
  VolatilityMetrics,
} from "@flexicredit/shared-types";
import { DEFAULT_POLICY_CONFIG } from "./policy.js";

export function evaluateDataQuality(
  incomes: readonly IncomeRecord[],
  expenses: readonly ExpenseRecord[],
  volatility: VolatilityMetrics,
  policy: PolicyConfig = DEFAULT_POLICY_CONFIG,
): DataQualityReport {
  const activeIncomes = incomes.filter((i) => !i.deleted);
  const activeExpenses = expenses.filter((e) => !e.deleted);

  // Duplicate detection by date + amount + source/category
  const seen = new Set<string>();
  let duplicateCandidateCount = 0;
  for (const inc of activeIncomes) {
    const key = `in|${inc.date}|${inc.amountPaise}|${inc.sourceName}`;
    if (seen.has(key)) duplicateCandidateCount += 1;
    seen.add(key);
  }
  for (const exp of activeExpenses) {
    const key = `ex|${exp.date}|${exp.amountPaise}|${exp.category}`;
    if (seen.has(key)) duplicateCandidateCount += 1;
    seen.add(key);
  }

  const unclassifiedCount =
    activeIncomes.filter((i) => i.sourceType === "other_synthetic" || !i.sourceName.trim()).length +
    activeExpenses.filter((e) => e.category === "other").length;

  const missingPayoutGapAlerts = volatility.maxConsecutiveZeroDays >= 10 ? 1 : 0;
  const hasSufficientHistory =
    volatility.observationDays >= policy.minHistoryDays &&
    volatility.incomeEventCount >= policy.minIncomeEvents;

  let completenessPct = 100;
  if (volatility.observationDays < 90) {
    completenessPct -= Math.round(((90 - volatility.observationDays) / 90) * 40);
  }
  if (activeExpenses.length < 5) completenessPct -= 20;
  if (duplicateCandidateCount > 0) completenessPct -= Math.min(15, duplicateCandidateCount * 3);
  if (unclassifiedCount > 0) completenessPct -= Math.min(15, unclassifiedCount * 2);
  if (!hasSufficientHistory) completenessPct = Math.min(completenessPct, 45);
  completenessPct = Math.max(0, Math.min(100, completenessPct));

  const suggestions: string[] = [];
  if (!hasSufficientHistory) {
    suggestions.push(
      `Add at least ${policy.minHistoryDays} days of synthetic income & expense history (${policy.minIncomeEvents}+ payout events) for higher reliability.`,
    );
  }
  if (duplicateCandidateCount > 0) {
    suggestions.push(`Review ${duplicateCandidateCount} potential duplicate transaction(s) in Activity.`);
  }
  if (unclassifiedCount > 0) {
    suggestions.push(`Categorize ${unclassifiedCount} "Other" transaction(s) to separate essential and business costs.`);
  }
  if (missingPayoutGapAlerts > 0) {
    suggestions.push(
      `Detected a ${volatility.maxConsecutiveZeroDays}-day zero-income gap. Confirm whether these were non-working days or missing logs.`,
    );
  }
  if (suggestions.length === 0) {
    suggestions.push("Synthetic cash-flow history is complete and consistent across income and expense categories.");
  }

  const statusLabel: DataQualityReport["statusLabel"] =
    completenessPct >= 80 && hasSufficientHistory
      ? "good"
      : completenessPct >= 50
        ? "partial"
        : "limited";

  return {
    completenessPct,
    observationDays: volatility.observationDays,
    duplicateCandidateCount,
    unclassifiedCount,
    missingPayoutGapAlerts,
    hasSufficientHistory,
    suggestions,
    statusLabel,
  };
}
