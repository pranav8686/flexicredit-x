import type { CalendarDate, Paise, RepaymentFrequency, StressClassification } from "./domain.js";

export type ScenarioKind = "optimistic" | "expected" | "adverse" | "custom";
export type SameDayOrderingConvention = "payout_before_repayment" | "repayment_before_payout";

export interface ScenarioParameters {
  name: string;
  kind: ScenarioKind;
  incomeMultiplier: number; // e.g., 1.15, 1.0, 0.75
  expenseMultiplier: number; // e.g., 0.95, 1.0, 1.15
  missedWorkingDaysPerMonth: number;
  payoutDelayDays: number;
  emergencyShockPaise: Paise;
  emergencyShockDayOffset?: number;
  fuelOrBusinessCostDeltaPct: number;
  rentDeltaPaise: Paise;
  proposedLoanPrincipalPaise: Paise;
  annualInterestBps: number;
  durationMonths: number;
  installmentFrequency: RepaymentFrequency;
  repaymentDayOffset: number; // day of month (1-28) or day of week (0-6)
  minimumLiquidityBufferPaise: Paise;
  horizonDays: number;
  sameDayOrdering: SameDayOrderingConvention;
}

export interface DailySimulationPoint {
  dayIndex: number;
  date: CalendarDate;
  openingBalancePaise: Paise;
  incomeReceivedPaise: Paise;
  essentialAndBusinessExpensePaise: Paise;
  existingObligationPaise: Paise;
  proposedRepaymentPaise: Paise;
  closingBalancePaise: Paise;
  bufferBreached: boolean;
  shortfallPaise: Paise;
  missedInstallment: boolean;
}

export interface ScenarioSimulationResult {
  kind: ScenarioKind;
  name: string;
  installmentAmountPaise: Paise;
  totalPrincipalPaise: Paise;
  totalInterestPaise: Paise;
  totalRepaymentPaise: Paise;
  minimumBalancePaise: Paise;
  endingBalancePaise: Paise;
  totalShortfallPaise: Paise;
  shortfallDays: number;
  bufferBreachDays: number;
  missedInstallmentsCount: number;
  stressClassification: StressClassification;
  timeline: DailySimulationPoint[];
}

export interface BaselineComparisonResult {
  mode: "same_requested_loan" | "recommended_amount";
  requestedPrincipalPaise: Paise;
  annualInterestBps: number;
  durationMonths: number;
  baseline: {
    assumedMonthlyIncomePaise: Paise;
    installmentToIncomeRatioPct: number;
    proposedInstallmentPaise: Paise;
    recommendedPrincipalPaise: Paise;
    simulation: ScenarioSimulationResult;
  };
  flexicredit: {
    conservativeMonthlyIncomePaise: Paise;
    feasibleInstallmentPaise: Paise;
    recommendedPrincipalPaise: Paise;
    recommendedFrequency: RepaymentFrequency;
    simulation: ScenarioSimulationResult;
  };
  deltas: {
    minimumBalanceDiffPaise: Paise;
    shortfallDaysDiff: number;
    bufferBreachDaysDiff: number;
    missedInstallmentsDiff: number;
    totalRepaymentCostDiffPaise: Paise;
  };
  methodologyNote: string;
}

export interface MonteCarloConfig {
  seed: number;
  iterations: number; // e.g., 1000, 5000, 10000
  horizonDays: number; // e.g., 90 or 180
  blockSizeDays: number; // circular block bootstrap length
  payoutDelayProbability: number; // 0..1
  maxPayoutDelayDays: number;
  expenseShockProbabilityPerMonth: number;
  expenseShockMeanPaise: Paise;
  proposedInstallmentPaise: Paise;
  installmentFrequency: RepaymentFrequency;
  repaymentDayOffset: number;
  minimumLiquidityBufferPaise: Paise;
}

export interface MonteCarloResult {
  seed: number;
  iterations: number;
  horizonDays: number;
  durationMs: number;
  shortfallPathFrequencyPct: number;
  bufferBreachPathFrequencyPct: number;
  expectedMinimumBalancePaise: Paise;
  p10MinimumBalancePaise: Paise;
  p50EndingBalancePaise: Paise;
  p95DownsideExposurePaise: Paise;
  meanStressDays: number;
  dailyPercentileBands: Array<{
    dayIndex: number;
    date: CalendarDate;
    p10BalancePaise: Paise;
    p25BalancePaise: Paise;
    p50BalancePaise: Paise;
    p75BalancePaise: Paise;
    p90BalancePaise: Paise;
  }>;
  assumptions: string[];
  disclaimer: string;
}

export interface RepaymentCandidate {
  id: string;
  frequency: RepaymentFrequency;
  repaymentDayOffset: number;
  durationMonths: number;
  installmentPaise: Paise;
  totalInterestPaise: Paise;
  totalRepaymentPaise: Paise;
  minimumBalancePaise: Paise;
  shortfallDays: number;
  bufferBreachDays: number;
  resilienceScore: number; // higher is safer
  feasible: boolean;
  rejectionReasons: string[];
  paretoOptimal: boolean;
  badges: Array<"lowest_stress" | "lowest_cost" | "fastest_repayment" | "best_payout_aligned" | "balanced">;
}

export interface OptimizationResult {
  requestedPrincipalPaise: Paise;
  annualInterestBps: number;
  feasibleCount: number;
  evaluatedCount: number;
  candidates: RepaymentCandidate[];
  paretoFrontier: RepaymentCandidate[];
  recommendedByGoal: {
    lowestStress?: RepaymentCandidate;
    lowestCost?: RepaymentCandidate;
    fastest?: RepaymentCandidate;
    bestPayoutAligned?: RepaymentCandidate;
    balanced?: RepaymentCandidate;
  };
  infeasibilityExplanation?: string;
}

export interface GoalToCreditPlan {
  goalTitle: string;
  targetPrincipalPaise: Paise;
  upfrontSavingsPaise: Paise;
  currentAffordablePrincipalPaise: Paise;
  principalGapPaise: Paise;
  alreadySustainable: boolean;
  levers: {
    additionalMonthlyIncomeNeededPaise: Paise;
    monthlyExpenseReductionNeededPaise: Paise;
    additionalEmergencyBufferNeededPaise: Paise;
    suggestedExtendedMonths: number | null;
    higherUpfrontSavingsNeededPaise: Paise;
  };
  roadmapSteps: Array<{
    stepNumber: number;
    title: string;
    detail: string;
  }>;
  disclaimer: string;
}
