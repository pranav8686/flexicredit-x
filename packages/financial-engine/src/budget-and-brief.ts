import type {
  AffordabilityAssessment,
  BriefPeriod,
  BudgetPlan,
  BudgetProgressItem,
  CalendarDate,
  ExpenseRecord,
  FlexiBriefSummary,
  IncomeRecord,
  ObligationRecord,
  Paise,
  SavingsGoal,
} from "@flexicredit/shared-types";
import { addDaysCalendar, formatINR, getTodayIST } from "@flexicredit/utilities";

/**
 * Generates suggested adaptive budget ranges anchored strictly to conservative income
 * (not inflated mean income) while protecting essential household & work expenses.
 */
export function buildSuggestedAdaptiveBudgets(
  uid: string,
  assessment: AffordabilityAssessment,
): BudgetPlan[] {
  const baseIncome = Math.max(0, assessment.conservativeMonthlyIncomePaise);
  const essentialFloor = Math.max(
    assessment.monthlyEssentialExpensesPaise,
    Math.round(baseIncome * 0.55),
  );
  const discretionaryCap = Math.max(0, Math.round((baseIncome - essentialFloor - assessment.monthlyExistingObligationsPaise) * 0.45));
  const nowIso = new Date().toISOString();

  return [
    {
      id: `budget_${uid}_essential`,
      uid,
      title: "Protected Household Essentials",
      category: "all_essential",
      period: "monthly",
      mode: "adaptive_conservative",
      limitPaise: essentialFloor,
      suggestedRangeMinPaise: Math.round(essentialFloor * 0.9),
      suggestedRangeMaxPaise: Math.round(essentialFloor * 1.1),
      protectEssentialFloor: true,
      notifyAtPct: 85,
      active: true,
      revision: 1,
      idempotencyKey: `budget_${uid}_essential`,
      sourceDevice: "script",
      clientUpdatedAt: nowIso,
      schemaVersion: "1.0.0",
    },
    {
      id: `budget_${uid}_fuel`,
      uid,
      title: "Work Fuel & Operations",
      category: "fuel",
      period: "weekly",
      mode: "adaptive_conservative",
      limitPaise: Math.max(50_000, Math.round(assessment.monthlyBusinessCostsPaise / 4.3)),
      suggestedRangeMinPaise: Math.round(assessment.monthlyBusinessCostsPaise / 4.8),
      suggestedRangeMaxPaise: Math.round(assessment.monthlyBusinessCostsPaise / 3.8),
      protectEssentialFloor: true,
      notifyAtPct: 80,
      active: true,
      revision: 1,
      idempotencyKey: `budget_${uid}_fuel`,
      sourceDevice: "script",
      clientUpdatedAt: nowIso,
      schemaVersion: "1.0.0",
    },
    {
      id: `budget_${uid}_discretionary`,
      uid,
      title: "Flexible Discretionary Spend",
      category: "all_discretionary",
      period: "monthly",
      mode: "adaptive_conservative",
      limitPaise: discretionaryCap,
      suggestedRangeMinPaise: Math.round(discretionaryCap * 0.7),
      suggestedRangeMaxPaise: discretionaryCap,
      protectEssentialFloor: false,
      notifyAtPct: 75,
      active: true,
      revision: 1,
      idempotencyKey: `budget_${uid}_discretionary`,
      sourceDevice: "script",
      clientUpdatedAt: nowIso,
      schemaVersion: "1.0.0",
    },
  ];
}

export function evaluateBudgetProgress(
  budgets: readonly BudgetPlan[],
  expenses: readonly ExpenseRecord[],
  asOfDate: CalendarDate = getTodayIST(),
): BudgetProgressItem[] {
  const activeExpenses = expenses.filter((e) => !e.deleted && e.nature !== "transfer");

  return budgets
    .filter((b) => b.active)
    .map((budget) => {
      const lookbackDays = budget.period === "weekly" ? 7 : 30;
      const windowStart = addDaysCalendar(asOfDate, -(lookbackDays - 1));

      const spentPaise = activeExpenses
        .filter((e) => e.date >= windowStart && e.date <= asOfDate)
        .filter((e) => {
          if (budget.category === "all_essential") return e.nature === "essential";
          if (budget.category === "all_discretionary") return e.nature === "discretionary";
          return e.category === budget.category;
        })
        .reduce((sum, e) => sum + e.amountPaise, 0);

      const remainingPaise = budget.limitPaise - spentPaise;
      const utilizationPct =
        budget.limitPaise > 0
          ? Number(((spentPaise / budget.limitPaise) * 100).toFixed(1))
          : spentPaise > 0
            ? 100
            : 0;

      const status: BudgetProgressItem["status"] =
        spentPaise > budget.limitPaise
          ? "exceeded"
          : utilizationPct >= budget.notifyAtPct
            ? "approaching_limit"
            : "within_budget";

      return {
        budget,
        spentPaise,
        remainingPaise,
        utilizationPct,
        status,
      };
    });
}

/**
 * Generates deterministic daily, weekly, or monthly Flexi Brief summaries
 * strictly from recorded synthetic data and verified assessment outputs.
 */
export function generateFlexiBrief(input: {
  period: BriefPeriod;
  incomes: readonly IncomeRecord[];
  expenses: readonly ExpenseRecord[];
  obligations: readonly ObligationRecord[];
  savingsGoals: readonly SavingsGoal[];
  assessment: AffordabilityAssessment;
  asOfDate?: CalendarDate;
}): FlexiBriefSummary {
  const asOfDate = input.asOfDate ?? getTodayIST();
  const days = input.period === "daily" ? 1 : input.period === "weekly" ? 7 : 30;
  const windowStart = addDaysCalendar(asOfDate, -(days - 1));
  const prevEnd = addDaysCalendar(windowStart, -1);
  const prevStart = addDaysCalendar(prevEnd, -(days - 1));

  const activeInc = input.incomes.filter((i) => !i.deleted && !i.isReimbursementOrTransfer);
  const activeExp = input.expenses.filter((e) => !e.deleted && e.nature !== "transfer");

  const incomeReceivedPaise = activeInc
    .filter((i) => i.date >= windowStart && i.date <= asOfDate)
    .reduce((acc, i) => acc + i.amountPaise, 0);

  const previousWindowIncomePaise = activeInc
    .filter((i) => i.date >= prevStart && i.date <= prevEnd)
    .reduce((acc, i) => acc + i.amountPaise, 0);

  const expensesRecordedPaise = activeExp
    .filter((e) => e.date >= windowStart && e.date <= asOfDate)
    .reduce((acc, e) => acc + e.amountPaise, 0);

  const previousWindowExpensesPaise = activeExp
    .filter((e) => e.date >= prevStart && e.date <= prevEnd)
    .reduce((acc, e) => acc + e.amountPaise, 0);

  const upcomingObligationsPaise = input.obligations
    .filter((o) => o.active)
    .reduce((acc, o) => acc + o.monthlyOrPeriodicAmountPaise, 0);

  const savingsTotalPaise = input.savingsGoals.reduce((acc, g) => acc + g.currentAmountPaise, 0);

  const highlights: string[] = [];
  highlights.push(
    `Recorded ${formatINR(incomeReceivedPaise)} in usable income and ${formatINR(expensesRecordedPaise)} in expenses during this ${input.period} window.`,
  );

  if (previousWindowIncomePaise > 0) {
    const diffPct = Math.round(
      ((incomeReceivedPaise - previousWindowIncomePaise) / previousWindowIncomePaise) * 100,
    );
    highlights.push(
      `Income is ${diffPct >= 0 ? `${diffPct}% above` : `${Math.abs(diffPct)}% below`} the prior ${input.period} window (${formatINR(previousWindowIncomePaise)}).`,
    );
  }

  highlights.push(
    input.assessment.requiredEmergencyBufferPaise > 0
      ? `Current emergency reserve coverage stands at approximately ${input.assessment.emergencyCoverageDays} days of essential costs.`
      : "No essential monthly expenses are logged yet; log rent, groceries, or work costs to compute emergency coverage days.",
  );

  let stressNotice: string | null = null;
  if (input.assessment.stressClassification === "high_projected_stress") {
    stressNotice =
      "Projected cash buffer is tight relative to obligations. Consider pausing new hypothetical borrowing and reviewing discretionary budgets.";
  } else if (input.assessment.reasonCodes.includes("PAYOUT_TIMING_MISMATCH")) {
    stressNotice =
      "Your next projected payment occurs before your expected payout. Explore a different hypothetical payment date.";
  }

  return {
    period: input.period,
    windowStart,
    windowEnd: asOfDate,
    incomeReceivedPaise,
    previousWindowIncomePaise,
    expensesRecordedPaise,
    previousWindowExpensesPaise,
    upcomingObligationsPaise,
    savingsTotalPaise,
    projectedSafeInstallmentPaise: input.assessment.timelineVerifiedInstallmentPaise,
    highlights,
    stressNotice,
  };
}
