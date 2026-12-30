import type {
  AffordabilityAssessment,
  CalendarDate,
  CounterfactualExplanation,
  ExpenseRecord,
  IncomeRecord,
  ObligationRecord,
  Paise,
  PolicyConfig,
  ReasonCode,
  StressClassification,
  UserProfile,
  WaterfallStep,
} from "@flexicredit/shared-types";
import {
  addDaysCalendar,
  calculateAffordablePrincipalPaise,
  clamp,
  formatINR,
  mean,
  totalInstallmentsForDuration,
} from "@flexicredit/utilities";
import { DEFAULT_POLICY_CONFIG, SIMULATION_DISCLAIMER } from "./policy.js";
import { analyzeIncomeVolatility } from "./volatility.js";
import { evaluateDataQuality } from "./data-quality.js";

export interface AffordabilityInput {
  profile: UserProfile;
  incomes: readonly IncomeRecord[];
  expenses: readonly ExpenseRecord[];
  obligations: readonly ObligationRecord[];
  policy?: PolicyConfig;
  computedBy?: "cloud_function" | "client_budget_mode";
  seed?: number;
  asOfDate?: CalendarDate;
}

interface TimelineVerificationResult {
  feasibleInstallmentPaise: Paise;
  minObservedBalancePaise: Paise;
  shortfallDaysAtInitialCeiling: number;
}

/**
 * Replays actual recent daily cash timing to verify that a candidate monthly installment
 * does not cause cash-flow depletion on repayment dates.
 */
function verifyTimelineLiquidity(
  incomes: readonly IncomeRecord[],
  expenses: readonly ExpenseRecord[],
  obligations: readonly ObligationRecord[],
  startingBalancePaise: Paise,
  minimumBufferPaise: Paise,
  initialCeilingPaise: Paise,
): TimelineVerificationResult {
  if (initialCeilingPaise <= 0) {
    return {
      feasibleInstallmentPaise: 0,
      minObservedBalancePaise: startingBalancePaise,
      shortfallDaysAtInitialCeiling: 0,
    };
  }

  const activeIncomes = incomes.filter((r) => !r.deleted && !r.isReimbursementOrTransfer);
  const activeExpenses = expenses.filter((r) => !r.deleted && r.nature !== "transfer");

  const dates = [...activeIncomes.map((i) => i.date), ...activeExpenses.map((e) => e.date)].sort();
  if (dates.length === 0) {
    return {
      feasibleInstallmentPaise: 0,
      minObservedBalancePaise: startingBalancePaise,
      shortfallDaysAtInitialCeiling: 0,
    };
  }

  const endDate = dates[dates.length - 1]!;
  const startDate = addDaysCalendar(endDate, -89); // 90-day timeline replay

  const dailyNetBeforeProposed = new Map<CalendarDate, Paise>();
  for (let i = 0; i < 90; i++) {
    dailyNetBeforeProposed.set(addDaysCalendar(startDate, i), 0);
  }
  for (const inc of activeIncomes) {
    if (inc.date >= startDate && inc.date <= endDate) {
      dailyNetBeforeProposed.set(inc.date, (dailyNetBeforeProposed.get(inc.date) ?? 0) + inc.amountPaise);
    }
  }
  for (const exp of activeExpenses) {
    if (exp.date >= startDate && exp.date <= endDate) {
      dailyNetBeforeProposed.set(exp.date, (dailyNetBeforeProposed.get(exp.date) ?? 0) - exp.amountPaise);
    }
  }

  // Spread modeled obligations on due days if no explicit obligation logs exist in window
  const hasExplicitObligationLogs = activeExpenses.some(
    (e) => e.date >= startDate && (e.nature === "obligation" || e.category === "existing_emi"),
  );
  const activeObs = obligations.filter((o) => o.active);

  function simulateForMonthlyInstallment(candidateMonthlyPaise: Paise): {
    minBalance: Paise;
    shortfallDays: number;
  } {
    let balance = startingBalancePaise;
    let minBalance = balance;
    let shortfallDays = 0;

    for (let i = 0; i < 90; i++) {
      const date = addDaysCalendar(startDate, i);
      balance += dailyNetBeforeProposed.get(date) ?? 0;
      const dayOfMonth = Number(date.slice(8, 10));

      if (!hasExplicitObligationLogs) {
        for (const ob of activeObs) {
          if (dayOfMonth === Math.min(28, ob.dueDayOfMonthOrWeek)) {
            balance -= ob.monthlyOrPeriodicAmountPaise;
          }
        }
      }

      // Evaluate standard 5th-of-month repayment stress
      if (dayOfMonth === 5) {
        balance -= candidateMonthlyPaise;
      }

      if (balance < minBalance) minBalance = balance;
      if (balance < 0) shortfallDays += 1;
    }
    return { minBalance, shortfallDays };
  }

  const initialSim = simulateForMonthlyInstallment(initialCeilingPaise);
  if (initialSim.shortfallDays === 0 && initialSim.minBalance >= Math.round(minimumBufferPaise * 0.25)) {
    return {
      feasibleInstallmentPaise: initialCeilingPaise,
      minObservedBalancePaise: initialSim.minBalance,
      shortfallDaysAtInitialCeiling: 0,
    };
  }

  // Binary search down to find timeline-sustainable monthly installment
  let lo = 0;
  let hi = initialCeilingPaise;
  let best = 0;
  let bestMinBal = initialSim.minBalance;

  for (let step = 0; step < 18; step++) {
    const mid = Math.floor((lo + hi) / 2);
    const res = simulateForMonthlyInstallment(mid);
    if (res.shortfallDays === 0) {
      best = mid;
      bestMinBal = res.minBalance;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  return {
    feasibleInstallmentPaise: best,
    minObservedBalancePaise: bestMinBal,
    shortfallDaysAtInitialCeiling: initialSim.shortfallDays,
  };
}

/**
 * Core deterministic FZ-4 Credit Affordability Intelligence Engine.
 * IMPORTANT: Never uses workerCategory or sensitive attributes in calculations (algorithmic fairness).
 */
export function computeAffordabilityAssessment(input: AffordabilityInput): AffordabilityAssessment {
  const policy = input.policy ?? DEFAULT_POLICY_CONFIG;
  const computedBy = input.computedBy ?? "client_budget_mode";
  const seed = input.seed ?? 42;

  const volatility = analyzeIncomeVolatility(
    input.incomes,
    input.expenses,
    input.obligations,
    policy,
    input.asOfDate,
  );
  const dataQuality = evaluateDataQuality(input.incomes, input.expenses, volatility, policy);

  const monthlySeries = volatility.monthlySeries;
  const monthlyEssentialExpensesPaise = Math.round(
    mean(monthlySeries.map((m) => m.essentialExpensePaise)),
  );
  const monthlyDiscretionaryExpensesPaise = Math.round(
    mean(monthlySeries.map((m) => m.discretionaryExpensePaise)),
  );
  const monthlyBusinessCostsPaise = Math.round(mean(monthlySeries.map((m) => m.businessCostPaise)));
  const monthlyExistingObligationsPaise = Math.round(mean(monthlySeries.map((m) => m.obligationPaise)));

  // Conservative income estimate: min(P25, mean - 0.5 * stdDev), floored at 0
  const meanMinusHalfStd = Math.max(
    0,
    volatility.meanMonthlyIncomePaise - Math.round(0.5 * volatility.stdDevMonthlyIncomePaise),
  );
  const conservativeMonthlyIncomePaise =
    volatility.classification === "insufficient_information"
      ? Math.round(volatility.meanMonthlyIncomePaise * 0.6)
      : Math.max(0, Math.min(volatility.p25MonthlyIncomePaise, meanMinusHalfStd));

  const requiredMonthlySavingsPaise = Math.round(
    (conservativeMonthlyIncomePaise * policy.requiredEmergencySavingsRateBps) / 10_000,
  );

  const availableConservativeSurplusPaise =
    conservativeMonthlyIncomePaise -
    monthlyEssentialExpensesPaise -
    monthlyBusinessCostsPaise -
    monthlyExistingObligationsPaise -
    requiredMonthlySavingsPaise;

  const safetyFactor = policy.safetyFactorsByVolatility[volatility.classification];
  const initialRepaymentCeilingPaise = Math.max(
    0,
    Math.round(Math.max(0, availableConservativeSurplusPaise) * safetyFactor),
  );

  const rawDailyEssentialAndBusiness = Math.round(
    (monthlyEssentialExpensesPaise + monthlyBusinessCostsPaise) / 30,
  );
  const hasRecordedCosts = rawDailyEssentialAndBusiness > 0;
  const dailyEssentialAndBusiness = Math.max(1, rawDailyEssentialAndBusiness);
  const requiredEmergencyBufferPaise = hasRecordedCosts
    ? dailyEssentialAndBusiness * policy.minimumCashBufferDays
    : 0;
  const availableLiquidityPaise =
    input.profile.currentLiquidBalancePaise + input.profile.emergencyFundBalancePaise;

  const timelineCheck = verifyTimelineLiquidity(
    input.incomes,
    input.expenses,
    input.obligations,
    input.profile.currentLiquidBalancePaise,
    requiredEmergencyBufferPaise,
    initialRepaymentCeilingPaise,
  );

  const timelineVerifiedInstallmentPaise =
    volatility.classification === "insufficient_information"
      ? 0
      : timelineCheck.feasibleInstallmentPaise;

  const suggestedDurationMonths = policy.defaultLoanMonths;
  const assumedAnnualInterestBps = policy.defaultAnnualInterestBps;
  const installmentsCount = totalInstallmentsForDuration(suggestedDurationMonths, "monthly");

  const hypotheticalAffordablePrincipalPaise = calculateAffordablePrincipalPaise(
    timelineVerifiedInstallmentPaise,
    assumedAnnualInterestBps,
    installmentsCount,
    "monthly",
  );

  const totalHypotheticalRepaymentPaise = timelineVerifiedInstallmentPaise * installmentsCount;

  const emergencyCoverageDays = hasRecordedCosts
    ? Math.round(availableLiquidityPaise / dailyEssentialAndBusiness)
    : 0;

  // Stress classification & synthetic resilience index (0..100, explicitly NOT a credit score)
  const reasonCodes: ReasonCode[] = [];
  if (volatility.classification === "insufficient_information") {
    reasonCodes.push("INSUFFICIENT_HISTORY");
  }
  if (volatility.classification === "highly_volatile") {
    reasonCodes.push("HIGH_INCOME_VOLATILITY");
  } else if (volatility.classification === "moderately_volatile") {
    reasonCodes.push("MODERATE_INCOME_VOLATILITY");
  }
  if (availableLiquidityPaise < requiredEmergencyBufferPaise) {
    reasonCodes.push("LIMITED_CASH_BUFFER");
  }
  if (timelineCheck.shortfallDaysAtInitialCeiling > 0) {
    reasonCodes.push("PAYOUT_TIMING_MISMATCH");
  }
  if (
    conservativeMonthlyIncomePaise > 0 &&
    monthlyExistingObligationsPaise / conservativeMonthlyIncomePaise > 0.3
  ) {
    reasonCodes.push("HIGH_EXISTING_OBLIGATIONS");
  }
  if (volatility.hhiConcentration > 0.65 && volatility.incomeEventCount >= 4) {
    reasonCodes.push("HIGH_INCOME_CONCENTRATION");
  }
  if (availableConservativeSurplusPaise <= 0) {
    reasonCodes.push("NEGATIVE_NET_CASH_FLOW");
  }
  if (reasonCodes.length === 0) {
    reasonCodes.push("SUSTAINABLE_CASH_FLOW");
  }

  let stressClassification: AffordabilityAssessment["stressClassification"] = "no_projected_issue";
  if (volatility.classification === "insufficient_information") {
    stressClassification = "insufficient_data";
  } else if (
    availableConservativeSurplusPaise <= 0 ||
    timelineVerifiedInstallmentPaise === 0 ||
    (hasRecordedCosts && emergencyCoverageDays < 5)
  ) {
    stressClassification = "high_projected_stress";
  } else if (
    timelineCheck.shortfallDaysAtInitialCeiling > 0 ||
    availableLiquidityPaise < requiredEmergencyBufferPaise
  ) {
    stressClassification = "caution";
  } else if (volatility.classification === "highly_volatile") {
    stressClassification = "monitor";
  }

  const bufferRatio = requiredEmergencyBufferPaise > 0 ? availableLiquidityPaise / requiredEmergencyBufferPaise : 1;
  const stabilityPart = clamp(100 - volatility.coefficientOfVariationPct, 0, 100) * 0.35;
  const bufferPart = clamp(bufferRatio * 50, 0, 100) * 0.35;
  const surplusRatio =
    conservativeMonthlyIncomePaise > 0
      ? availableConservativeSurplusPaise / conservativeMonthlyIncomePaise
      : 0;
  const surplusPart = clamp(surplusRatio * 180, 0, 100) * 0.3;
  const resilienceIndex =
    volatility.classification === "insufficient_information"
      ? 0
      : Math.round(clamp(stabilityPart + bufferPart + surplusPart, 0, 100));

  // Build ExplainMyCredit waterfall
  const waterfall: WaterfallStep[] = [];
  let running = conservativeMonthlyIncomePaise;
  waterfall.push({
    key: "conservative_income",
    label: "Conservative Monthly Income",
    amountPaise: conservativeMonthlyIncomePaise,
    runningTotalPaise: running,
    kind: "addition",
    description: `Lower of 25th percentile (${formatINR(volatility.p25MonthlyIncomePaise)}) and mean minus 0.5 SD (${formatINR(meanMinusHalfStd)}).`,
  });
  running -= monthlyEssentialExpensesPaise;
  waterfall.push({
    key: "essential_expenses",
    label: "Essential Living Expenses",
    amountPaise: -monthlyEssentialExpensesPaise,
    runningTotalPaise: running,
    kind: "deduction",
    description: "Protected household essentials (housing, food, groceries, healthcare, utilities).",
  });
  running -= monthlyBusinessCostsPaise;
  waterfall.push({
    key: "business_costs",
    label: "Income-Generating Costs",
    amountPaise: -monthlyBusinessCostsPaise,
    runningTotalPaise: running,
    kind: "deduction",
    description: "Fuel, vehicle upkeep, and direct work costs excluded from usable surplus.",
  });
  running -= monthlyExistingObligationsPaise;
  waterfall.push({
    key: "existing_obligations",
    label: "Existing Obligations",
    amountPaise: -monthlyExistingObligationsPaise,
    runningTotalPaise: running,
    kind: "deduction",
    description: "Current EMIs and fixed recurring debt commitments.",
  });
  running -= requiredMonthlySavingsPaise;
  waterfall.push({
    key: "required_savings",
    label: "Emergency Reserve Contribution",
    amountPaise: -requiredMonthlySavingsPaise,
    runningTotalPaise: running,
    kind: "deduction",
    description: `${policy.requiredEmergencySavingsRateBps / 100}% buffer contribution to sustain resilience.`,
  });
  waterfall.push({
    key: "safety_factor",
    label: `Volatility Safety Factor (${Math.round(safetyFactor * 100)}%)`,
    amountPaise: initialRepaymentCeilingPaise - Math.max(0, running),
    runningTotalPaise: initialRepaymentCeilingPaise,
    kind: "multiplier",
    description: `Scales positive surplus for ${volatility.classification.replace(/_/g, " ")} earnings.`,
  });
  waterfall.push({
    key: "timeline_verified",
    label: "Timeline-Verified Installment Capacity",
    amountPaise: timelineVerifiedInstallmentPaise - initialRepaymentCeilingPaise,
    runningTotalPaise: timelineVerifiedInstallmentPaise,
    kind: "result",
    description:
      timelineCheck.shortfallDaysAtInitialCeiling > 0
        ? `Adjusted from ${formatINR(initialRepaymentCeilingPaise)} to prevent intra-month cash depletion.`
        : "Passed 90-day daily cash-flow liquidity verification.",
  });

  // Deterministic counterfactual explanations (re-running engine math, not heuristics)
  const counterfactuals = buildDeterministicCounterfactuals(input, timelineVerifiedInstallmentPaise, policy);

  return {
    assessmentId: `asmt_${input.profile.uid}_rev${input.profile.dataRevision}`,
    uid: input.profile.uid,
    computedAt: new Date().toISOString(),
    computedBy,
    engineVersion: policy.engineVersion,
    policyVersion: policy.policyVersion,
    dataRevision: input.profile.dataRevision,
    seed,
    conservativeMonthlyIncomePaise,
    monthlyEssentialExpensesPaise,
    monthlyDiscretionaryExpensesPaise,
    monthlyBusinessCostsPaise,
    monthlyExistingObligationsPaise,
    requiredMonthlySavingsPaise,
    availableConservativeSurplusPaise,
    safetyFactor,
    initialRepaymentCeilingPaise,
    timelineVerifiedInstallmentPaise,
    hypotheticalAffordablePrincipalPaise,
    suggestedDurationMonths,
    assumedAnnualInterestBps,
    totalHypotheticalRepaymentPaise,
    requiredEmergencyBufferPaise,
    availableLiquidityPaise,
    emergencyCoverageDays,
    resilienceIndex,
    stressClassification,
    volatility,
    dataQuality,
    reasonCodes,
    waterfall,
    counterfactuals,
    assumptions: [
      `Conservative monthly income uses min(P25, Mean - 0.5*SD) with zero-income days included.`,
      `Illustrative amortization assumes ${assumedAnnualInterestBps / 100}% annual interest over ${suggestedDurationMonths} months.`,
      `Emergency buffer benchmark targets ${policy.minimumCashBufferDays} days of essential and work costs.`,
      `Worker category is never used as a risk penalty or adjustment factor.`,
    ],
    limitations: [
      "Synthetic financial records only; real-world income shocks may exceed historical observation bounds.",
      "Simulated resilience index and shortfall indicators are not credit bureau scores or default probabilities.",
    ],
    disclaimer: SIMULATION_DISCLAIMER,
  };
}

function buildDeterministicCounterfactuals(
  baseInput: AffordabilityInput,
  baseInstallmentPaise: Paise,
  policy: PolicyConfig,
): CounterfactualExplanation[] {
  const counterfactuals: CounterfactualExplanation[] = [];

  // 1. Essential expenses ₹1,500 lower per month (simulated by scaling essential expenses proportionally)
  const totalEssential = baseInput.expenses
    .filter((e) => !e.deleted && e.nature === "essential")
    .reduce((acc, e) => acc + e.amountPaise, 0);
  if (totalEssential > 0) {
    const monthsApprox = Math.max(1, Math.round(baseInput.incomes.length > 0 ? 3 : 1));
    const reductionTotal = 150_000 * monthsApprox; // ₹1,500/mo
    const factor = Math.max(0.4, (totalEssential - reductionTotal) / totalEssential);
    const modifiedExpenses = baseInput.expenses.map((e) =>
      e.nature === "essential" ? { ...e, amountPaise: Math.round(e.amountPaise * factor) } : e,
    );
    const alt = evaluateInstallmentOnly({ ...baseInput, expenses: modifiedExpenses }, policy);
    counterfactuals.push({
      id: "cf_lower_expenses",
      variable: "essential_expenses",
      deltaDescription: "Essential expenses ₹1,500/month lower",
      previousCapacityPaise: baseInstallmentPaise,
      newCapacityPaise: alt,
      deltaCapacityPaise: alt - baseInstallmentPaise,
      plainLanguage: `If hypothetical essential expenses were ₹1,500/month lower, simulated sustainable installment capacity would change from ${formatINR(baseInstallmentPaise)} to ${formatINR(alt)}.`,
    });
  }

  // 2. Liquid buffer +₹5,000
  const higherLiquidityProfile: UserProfile = {
    ...baseInput.profile,
    currentLiquidBalancePaise: baseInput.profile.currentLiquidBalancePaise + 500_000,
  };
  const altBuffer = evaluateInstallmentOnly({ ...baseInput, profile: higherLiquidityProfile }, policy);
  counterfactuals.push({
    id: "cf_higher_buffer",
    variable: "liquid_buffer",
    deltaDescription: "Starting liquid balance ₹5,000 higher",
    previousCapacityPaise: baseInstallmentPaise,
    newCapacityPaise: altBuffer,
    deltaCapacityPaise: altBuffer - baseInstallmentPaise,
    plainLanguage: `With ₹5,000 additional cash buffer to bridge payout timing gaps, simulated installment capacity changes from ${formatINR(baseInstallmentPaise)} to ${formatINR(altBuffer)}.`,
  });

  // 3. Income +10% across payouts
  const boostedIncomes = baseInput.incomes.map((i) => ({
    ...i,
    amountPaise: Math.round(i.amountPaise * 1.1),
  }));
  const altIncome = evaluateInstallmentOnly({ ...baseInput, incomes: boostedIncomes }, policy);
  counterfactuals.push({
    id: "cf_income_boost",
    variable: "income",
    deltaDescription: "Usable earnings 10% higher",
    previousCapacityPaise: baseInstallmentPaise,
    newCapacityPaise: altIncome,
    deltaCapacityPaise: altIncome - baseInstallmentPaise,
    plainLanguage: `If usable earnings increased by 10% across existing payouts, simulated installment capacity would move from ${formatINR(baseInstallmentPaise)} to ${formatINR(altIncome)}.`,
  });

  return counterfactuals;
}

function evaluateInstallmentOnly(input: AffordabilityInput, policy: PolicyConfig): Paise {
  const vol = analyzeIncomeVolatility(input.incomes, input.expenses, input.obligations, policy, input.asOfDate);
  if (vol.classification === "insufficient_information") return 0;

  const monthlyEssential = Math.round(mean(vol.monthlySeries.map((m) => m.essentialExpensePaise)));
  const monthlyBusiness = Math.round(mean(vol.monthlySeries.map((m) => m.businessCostPaise)));
  const monthlyObligations = Math.round(mean(vol.monthlySeries.map((m) => m.obligationPaise)));
  const meanMinusHalfStd = Math.max(0, vol.meanMonthlyIncomePaise - Math.round(0.5 * vol.stdDevMonthlyIncomePaise));
  const conservativeIncome = Math.max(0, Math.min(vol.p25MonthlyIncomePaise, meanMinusHalfStd));
  const reqSavings = Math.round((conservativeIncome * policy.requiredEmergencySavingsRateBps) / 10_000);
  const surplus = conservativeIncome - monthlyEssential - monthlyBusiness - monthlyObligations - reqSavings;
  const ceiling = Math.max(0, Math.round(Math.max(0, surplus) * policy.safetyFactorsByVolatility[vol.classification]));
  const dailyReq = Math.max(1, Math.round((monthlyEssential + monthlyBusiness) / 30));
  const buffer = dailyReq * policy.minimumCashBufferDays;

  return verifyTimelineLiquidity(
    input.incomes,
    input.expenses,
    input.obligations,
    input.profile.currentLiquidBalancePaise,
    buffer,
    ceiling,
  ).feasibleInstallmentPaise;
}
