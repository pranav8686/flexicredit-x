import type { Paise, RepaymentFrequency } from "@flexicredit/shared-types";
import {
  calculateAffordablePrincipalPaise,
  calculatePeriodicInstallmentPaise,
  mean,
  stdDevPopulation,
  totalInstallmentsForDuration,
} from "@flexicredit/utilities";

export function calcEmiSummary(input: {
  principalPaise: Paise;
  annualInterestBps: number;
  durationMonths: number;
  frequency?: RepaymentFrequency;
}) {
  const frequency = input.frequency ?? "monthly";
  const installmentCount = totalInstallmentsForDuration(input.durationMonths, frequency);
  const installmentPaise = calculatePeriodicInstallmentPaise(
    input.principalPaise,
    input.annualInterestBps,
    installmentCount,
    frequency,
  );
  const totalRepaymentPaise = installmentPaise * installmentCount;
  const totalInterestPaise = Math.max(0, totalRepaymentPaise - input.principalPaise);
  return {
    installmentCount,
    installmentPaise,
    totalRepaymentPaise,
    totalInterestPaise,
  };
}

export function calcSimpleInterest(input: {
  principalPaise: Paise;
  annualInterestBps: number;
  years: number;
}) {
  if (input.principalPaise <= 0 || input.years <= 0) {
    return { interestPaise: 0, maturityAmountPaise: Math.max(0, input.principalPaise) };
  }
  const interestPaise = Math.round(
    input.principalPaise * (input.annualInterestBps / 10_000) * input.years,
  );
  return {
    interestPaise,
    maturityAmountPaise: input.principalPaise + interestPaise,
  };
}

export function calcCompoundInterest(input: {
  principalPaise: Paise;
  annualInterestBps: number;
  years: number;
  compoundsPerYear?: number;
}) {
  const n = Math.max(1, input.compoundsPerYear ?? 12);
  if (input.principalPaise <= 0 || input.years <= 0) {
    return { interestPaise: 0, maturityAmountPaise: Math.max(0, input.principalPaise) };
  }
  const r = input.annualInterestBps / 10_000;
  const maturityAmountPaise = Math.round(
    input.principalPaise * Math.pow(1 + r / n, n * input.years),
  );
  return {
    interestPaise: Math.max(0, maturityAmountPaise - input.principalPaise),
    maturityAmountPaise,
  };
}

export function calcHypotheticalAffordability(input: {
  conservativeMonthlyIncomePaise: Paise;
  essentialMonthlyExpensesPaise: Paise;
  existingObligationsPaise: Paise;
  safetyFactorPct: number;
  annualInterestBps: number;
  durationMonths: number;
}) {
  const freeSurplusPaise = Math.max(
    0,
    input.conservativeMonthlyIncomePaise -
      input.essentialMonthlyExpensesPaise -
      input.existingObligationsPaise,
  );
  const maxSafeInstallmentPaise = Math.round(
    (freeSurplusPaise * Math.max(0, Math.min(100, input.safetyFactorPct))) / 100,
  );
  const affordablePrincipalPaise = calculateAffordablePrincipalPaise(
    maxSafeInstallmentPaise,
    input.annualInterestBps,
    input.durationMonths,
    "monthly",
  );
  return {
    freeSurplusPaise,
    maxSafeInstallmentPaise,
    affordablePrincipalPaise,
  };
}

export function calcSavingsGoalTimeline(input: {
  targetPaise: Paise;
  currentSavedPaise: Paise;
  monthlyContributionPaise: Paise;
  annualYieldBps?: number;
}) {
  const remainingPaise = Math.max(0, input.targetPaise - input.currentSavedPaise);
  if (remainingPaise === 0) {
    return { monthsToGoal: 0, remainingPaise: 0, projectedInterestEarnedPaise: 0 };
  }
  if (input.monthlyContributionPaise <= 0) {
    return { monthsToGoal: null, remainingPaise, projectedInterestEarnedPaise: 0 };
  }
  const monthlyRate = (input.annualYieldBps ?? 0) / 10_000 / 12;
  let balance = input.currentSavedPaise;
  let contributed = input.currentSavedPaise;
  let months = 0;
  while (balance < input.targetPaise && months < 600) {
    balance = Math.round(balance * (1 + monthlyRate) + input.monthlyContributionPaise);
    contributed += input.monthlyContributionPaise;
    months += 1;
  }
  return {
    monthsToGoal: months >= 600 ? null : months,
    remainingPaise,
    projectedInterestEarnedPaise: Math.max(0, balance - contributed),
  };
}

export function calcEmergencyFundTarget(input: {
  monthlyEssentialExpensesPaise: Paise;
  targetMonths: number;
  currentReservePaise: Paise;
}) {
  const recommendedTargetPaise = Math.max(
    0,
    Math.round(input.monthlyEssentialExpensesPaise * Math.max(0, input.targetMonths)),
  );
  const shortfallPaise = Math.max(0, recommendedTargetPaise - input.currentReservePaise);
  const currentCoverageMonths =
    input.monthlyEssentialExpensesPaise > 0
      ? Math.round((input.currentReservePaise / input.monthlyEssentialExpensesPaise) * 10) / 10
      : 0;
  return {
    recommendedTargetPaise,
    shortfallPaise,
    currentCoverageMonths,
  };
}

export function calcInflationFutureCost(input: {
  presentCostPaise: Paise;
  annualInflationBps: number;
  years: number;
}) {
  if (input.presentCostPaise <= 0 || input.years <= 0) {
    return { futureCostPaise: Math.max(0, input.presentCostPaise), purchasingPowerLossPaise: 0 };
  }
  const futureCostPaise = Math.round(
    input.presentCostPaise * Math.pow(1 + input.annualInflationBps / 10_000, input.years),
  );
  return {
    futureCostPaise,
    purchasingPowerLossPaise: Math.max(0, futureCostPaise - input.presentCostPaise),
  };
}

export function calcBusinessProfit(input: {
  revenuePaise: Paise;
  fixedCostsPaise: Paise;
  variableCostsPaise: Paise;
}) {
  const totalCostPaise = input.fixedCostsPaise + input.variableCostsPaise;
  const netProfitPaise = input.revenuePaise - totalCostPaise;
  const marginPct =
    input.revenuePaise > 0 ? Math.round((netProfitPaise / input.revenuePaise) * 1000) / 10 : 0;
  return { totalCostPaise, netProfitPaise, marginPct };
}

export function calcIncomeVariabilityFromSeries(periodIncomesPaise: readonly Paise[]) {
  if (periodIncomesPaise.length < 2) {
    return {
      meanPaise: periodIncomesPaise[0] ?? 0,
      stdDevPaise: 0,
      coefficientOfVariationPct: 0,
      minPaise: periodIncomesPaise[0] ?? 0,
      maxPaise: periodIncomesPaise[0] ?? 0,
    };
  }
  const avg = Math.round(mean(periodIncomesPaise));
  const std = Math.round(stdDevPopulation(periodIncomesPaise));
  const cv = avg > 0 ? Math.round((std / avg) * 1000) / 10 : 0;
  return {
    meanPaise: avg,
    stdDevPaise: std,
    coefficientOfVariationPct: cv,
    minPaise: Math.min(...periodIncomesPaise),
    maxPaise: Math.max(...periodIncomesPaise),
  };
}

export function calcBreakEvenUnits(input: {
  fixedCostPaise: Paise;
  sellingPricePerUnitPaise: Paise;
  variableCostPerUnitPaise: Paise;
}) {
  const contributionMarginPaise = input.sellingPricePerUnitPaise - input.variableCostPerUnitPaise;
  if (contributionMarginPaise <= 0) {
    return {
      contributionMarginPaise,
      breakEvenUnits: null,
      breakEvenRevenuePaise: null,
    };
  }
  const breakEvenUnits = Math.ceil(input.fixedCostPaise / contributionMarginPaise);
  return {
    contributionMarginPaise,
    breakEvenUnits,
    breakEvenRevenuePaise: breakEvenUnits * input.sellingPricePerUnitPaise,
  };
}

export interface DebtItemInput {
  id: string;
  label: string;
  balancePaise: Paise;
  annualInterestBps: number;
  minMonthlyPaymentPaise: Paise;
}

function simulateDebtStrategy(
  debts: readonly DebtItemInput[],
  extraMonthlyPaise: Paise,
  order: "avalanche" | "snowball",
): { monthsToPayoff: number; totalInterestPaise: Paise; totalPaidPaise: Paise } {
  const state = debts
    .filter((d) => d.balancePaise > 0)
    .map((d) => ({ ...d }));
  let months = 0;
  let totalInterestPaise = 0;
  let totalPaidPaise = 0;

  while (state.some((d) => d.balancePaise > 0) && months < 360) {
    months += 1;
    // Monthly interest accrual
    for (const d of state) {
      if (d.balancePaise <= 0) continue;
      const interest = Math.round((d.balancePaise * d.annualInterestBps) / 10_000 / 12);
      d.balancePaise += interest;
      totalInterestPaise += interest;
    }

    // Pay minimum on each active debt
    let freedBudget = extraMonthlyPaise;
    for (const d of state) {
      if (d.balancePaise <= 0) continue;
      const pay = Math.min(d.balancePaise, Math.max(0, d.minMonthlyPaymentPaise));
      d.balancePaise -= pay;
      totalPaidPaise += pay;
      if (pay < d.minMonthlyPaymentPaise) {
        freedBudget += d.minMonthlyPaymentPaise - pay;
      }
    }

    // Direct extra payment to priority debt
    const sortedActive = state
      .filter((d) => d.balancePaise > 0)
      .sort((a, b) =>
        order === "avalanche"
          ? b.annualInterestBps - a.annualInterestBps
          : a.balancePaise - b.balancePaise,
      );
    let remainingExtra = freedBudget;
    for (const target of sortedActive) {
      if (remainingExtra <= 0) break;
      const apply = Math.min(target.balancePaise, remainingExtra);
      target.balancePaise -= apply;
      totalPaidPaise += apply;
      remainingExtra -= apply;
    }
  }

  return { monthsToPayoff: months, totalInterestPaise, totalPaidPaise };
}

export function compareDebtRepaymentStrategies(
  debts: readonly DebtItemInput[],
  extraMonthlyPaise: Paise,
) {
  const avalanche = simulateDebtStrategy(debts, extraMonthlyPaise, "avalanche");
  const snowball = simulateDebtStrategy(debts, extraMonthlyPaise, "snowball");
  return {
    avalanche,
    snowball,
    interestSavedByAvalanchePaise: Math.max(0, snowball.totalInterestPaise - avalanche.totalInterestPaise),
  };
}
