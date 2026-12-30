import type {
  AffordabilityAssessment,
  BaselineComparisonResult,
  CalendarDate,
  ExpenseRecord,
  IncomeRecord,
  ObligationRecord,
  Paise,
  RepaymentFrequency,
  UserProfile,
} from "@flexicredit/shared-types";
import { DEFAULT_POLICY_CONFIG } from "@flexicredit/financial-engine";
import {
  calculateAffordablePrincipalPaise,
  calculatePeriodicInstallmentPaise,
  totalInstallmentsForDuration,
} from "@flexicredit/utilities";
import { runDailyScenarioSimulation } from "./scenarios.js";

/**
 * Compares a Traditional Fixed-Income Baseline (mean monthly income * 35% ratio, fixed 5th-of-month EMI)
 * against FlexiCredit X under identical borrower records, interest assumptions, and evaluation horizon.
 */
export function compareBaselineVsFlexiCredit(input: {
  profile: UserProfile;
  incomes: readonly IncomeRecord[];
  expenses: readonly ExpenseRecord[];
  obligations: readonly ObligationRecord[];
  assessment: AffordabilityAssessment;
  mode: "same_requested_loan" | "recommended_amount";
  requestedPrincipalPaise: Paise;
  annualInterestBps?: number;
  durationMonths?: number;
  flexiFrequency?: RepaymentFrequency;
  flexiRepaymentDayOffset?: number;
  horizonDays?: number;
  startDate?: CalendarDate;
}): BaselineComparisonResult {
  const annualInterestBps = input.annualInterestBps ?? DEFAULT_POLICY_CONFIG.defaultAnnualInterestBps;
  const durationMonths = input.durationMonths ?? DEFAULT_POLICY_CONFIG.defaultLoanMonths;
  const horizonDays = input.horizonDays ?? 90;

  const assumedMonthlyIncomePaise = input.assessment.volatility.meanMonthlyIncomePaise;
  const baselineRatioBps = DEFAULT_POLICY_CONFIG.baselineInstallmentToIncomeRatioBps;
  const baselineMonthlyCapacityPaise = Math.round((assumedMonthlyIncomePaise * baselineRatioBps) / 10_000);
  const baselineRecommendedPrincipalPaise = calculateAffordablePrincipalPaise(
    baselineMonthlyCapacityPaise,
    annualInterestBps,
    totalInstallmentsForDuration(durationMonths, "monthly"),
    "monthly",
  );

  const flexiFrequency: RepaymentFrequency = input.flexiFrequency ?? "fortnightly";
  const flexiMonthlyCapacityPaise = input.assessment.timelineVerifiedInstallmentPaise;
  const flexiRecommendedPrincipalPaise = calculateAffordablePrincipalPaise(
    flexiMonthlyCapacityPaise,
    annualInterestBps,
    durationMonths,
    "monthly",
  );

  const baselinePrincipalToTest =
    input.mode === "same_requested_loan"
      ? input.requestedPrincipalPaise
      : baselineRecommendedPrincipalPaise;

  const flexiPrincipalToTest =
    input.mode === "same_requested_loan"
      ? Math.min(input.requestedPrincipalPaise, flexiRecommendedPrincipalPaise)
      : flexiRecommendedPrincipalPaise;

  const baselineSim = runDailyScenarioSimulation(
    input.profile,
    input.incomes,
    input.expenses,
    input.obligations,
    {
      name: "Traditional Fixed-Income Baseline",
      kind: "expected",
      incomeMultiplier: 1.0,
      expenseMultiplier: 1.0,
      missedWorkingDaysPerMonth: 1,
      payoutDelayDays: 1,
      emergencyShockPaise: 0,
      fuelOrBusinessCostDeltaPct: 0,
      rentDeltaPaise: 0,
      proposedLoanPrincipalPaise: baselinePrincipalToTest,
      annualInterestBps,
      durationMonths,
      installmentFrequency: "monthly",
      repaymentDayOffset: 5,
      minimumLiquidityBufferPaise: input.assessment.requiredEmergencyBufferPaise,
      horizonDays,
      sameDayOrdering: "payout_before_repayment",
    },
    input.startDate,
  );

  const flexiSim = runDailyScenarioSimulation(
    input.profile,
    input.incomes,
    input.expenses,
    input.obligations,
    {
      name: "FlexiCredit X Volatility-Aware",
      kind: "expected",
      incomeMultiplier: 1.0,
      expenseMultiplier: 1.0,
      missedWorkingDaysPerMonth: 1,
      payoutDelayDays: 1,
      emergencyShockPaise: 0,
      fuelOrBusinessCostDeltaPct: 0,
      rentDeltaPaise: 0,
      proposedLoanPrincipalPaise: flexiPrincipalToTest,
      annualInterestBps,
      durationMonths,
      installmentFrequency: flexiFrequency,
      repaymentDayOffset: input.flexiRepaymentDayOffset ?? 5,
      minimumLiquidityBufferPaise: input.assessment.requiredEmergencyBufferPaise,
      horizonDays,
      sameDayOrdering: "payout_before_repayment",
    },
    input.startDate,
  );

  const baselineInstallment = calculatePeriodicInstallmentPaise(
    baselinePrincipalToTest,
    annualInterestBps,
    durationMonths,
    "monthly",
  );
  const flexiInstallment = calculatePeriodicInstallmentPaise(
    flexiPrincipalToTest,
    annualInterestBps,
    totalInstallmentsForDuration(durationMonths, flexiFrequency),
    flexiFrequency,
  );

  return {
    mode: input.mode,
    requestedPrincipalPaise: input.requestedPrincipalPaise,
    annualInterestBps,
    durationMonths,
    baseline: {
      assumedMonthlyIncomePaise,
      installmentToIncomeRatioPct: baselineRatioBps / 100,
      proposedInstallmentPaise: baselineInstallment,
      recommendedPrincipalPaise: baselineRecommendedPrincipalPaise,
      simulation: baselineSim,
    },
    flexicredit: {
      conservativeMonthlyIncomePaise: input.assessment.conservativeMonthlyIncomePaise,
      feasibleInstallmentPaise: flexiInstallment,
      recommendedPrincipalPaise: flexiRecommendedPrincipalPaise,
      recommendedFrequency: flexiFrequency,
      simulation: flexiSim,
    },
    deltas: {
      minimumBalanceDiffPaise: flexiSim.minimumBalancePaise - baselineSim.minimumBalancePaise,
      shortfallDaysDiff: flexiSim.shortfallDays - baselineSim.shortfallDays,
      bufferBreachDaysDiff: flexiSim.bufferBreachDays - baselineSim.bufferBreachDays,
      missedInstallmentsDiff: flexiSim.missedInstallmentsCount - baselineSim.missedInstallmentsCount,
      totalRepaymentCostDiffPaise: flexiSim.totalRepaymentPaise - baselineSim.totalRepaymentPaise,
    },
    methodologyNote:
      "Both approaches evaluated on identical synthetic borrower transactions, interest assumptions, and 90-day timing. Results represent simulated cash-flow behavior under model assumptions, not demonstrated real-world default reductions.",
  };
}
