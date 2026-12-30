import type {
  CalendarDate,
  Paise,
  RepaymentFrequency,
  StressClassification,
  VolatilityClassification,
} from "./domain.js";

export type ReasonCode =
  | "SUSTAINABLE_CASH_FLOW"
  | "HIGH_INCOME_VOLATILITY"
  | "MODERATE_INCOME_VOLATILITY"
  | "LIMITED_CASH_BUFFER"
  | "PAYOUT_TIMING_MISMATCH"
  | "HIGH_EXISTING_OBLIGATIONS"
  | "HIGH_INCOME_CONCENTRATION"
  | "NEGATIVE_NET_CASH_FLOW"
  | "INSUFFICIENT_HISTORY";

export interface VolatilityMetrics {
  observationDays: number;
  activeIncomeDays: number;
  zeroIncomeDays: number;
  incomeEventCount: number;
  totalUsableIncomePaise: Paise;
  excludedTransfersPaise: Paise;
  meanMonthlyIncomePaise: Paise;
  medianMonthlyIncomePaise: Paise;
  stdDevMonthlyIncomePaise: Paise;
  coefficientOfVariationPct: number;
  madMonthlyPaise: Paise;
  downsideDeviationMonthlyPaise: Paise;
  p10MonthlyIncomePaise: Paise;
  p25MonthlyIncomePaise: Paise;
  p75MonthlyIncomePaise: Paise;
  p90MonthlyIncomePaise: Paise;
  minMonthlyIncomePaise: Paise;
  maxMonthlyIncomePaise: Paise;
  incomeGrowthPct: number;
  incomeGapFrequencyPct: number;
  maxConsecutiveZeroDays: number;
  historicalDrawdownPct: number;
  hhiConcentration: number; // 0 to 1
  payoutRegularityScore: number; // 0 to 100
  sourceBreakdown: Array<{
    sourceName: string;
    sourceType: string;
    totalPaise: Paise;
    sharePct: number;
    eventCount: number;
  }>;
  monthlySeries: Array<{
    month: string; // YYYY-MM
    incomePaise: Paise;
    essentialExpensePaise: Paise;
    discretionaryExpensePaise: Paise;
    businessCostPaise: Paise;
    obligationPaise: Paise;
    netCashFlowPaise: Paise;
  }>;
  classification: VolatilityClassification;
}

export interface WaterfallStep {
  key: string;
  label: string;
  amountPaise: Paise;
  runningTotalPaise: Paise;
  kind: "addition" | "deduction" | "multiplier" | "result";
  description: string;
}

export interface CounterfactualExplanation {
  id: string;
  variable: string;
  deltaDescription: string;
  previousCapacityPaise: Paise;
  newCapacityPaise: Paise;
  deltaCapacityPaise: Paise;
  plainLanguage: string;
}

export interface DataQualityReport {
  completenessPct: number;
  observationDays: number;
  duplicateCandidateCount: number;
  unclassifiedCount: number;
  missingPayoutGapAlerts: number;
  hasSufficientHistory: boolean;
  suggestions: string[];
  statusLabel: "good" | "partial" | "limited";
}

export interface AffordabilityAssessment {
  assessmentId: string;
  uid: string;
  computedAt: string;
  computedBy: "cloud_function" | "client_budget_mode";
  engineVersion: string;
  policyVersion: string;
  dataRevision: number;
  seed: number;

  // Core computed figures (integer paise)
  conservativeMonthlyIncomePaise: Paise;
  monthlyEssentialExpensesPaise: Paise;
  monthlyDiscretionaryExpensesPaise: Paise;
  monthlyBusinessCostsPaise: Paise;
  monthlyExistingObligationsPaise: Paise;
  requiredMonthlySavingsPaise: Paise;
  availableConservativeSurplusPaise: Paise;
  safetyFactor: number;
  initialRepaymentCeilingPaise: Paise;
  timelineVerifiedInstallmentPaise: Paise;
  hypotheticalAffordablePrincipalPaise: Paise;
  suggestedDurationMonths: number;
  assumedAnnualInterestBps: number;
  totalHypotheticalRepaymentPaise: Paise;
  requiredEmergencyBufferPaise: Paise;

  // Liquidity & resilience
  availableLiquidityPaise: Paise;
  emergencyCoverageDays: number;
  resilienceIndex: number; // 0 to 100 synthetic composite (explicitly not a credit score)
  stressClassification: StressClassification;
  volatility: VolatilityMetrics;
  dataQuality: DataQualityReport;

  // Explainability
  reasonCodes: ReasonCode[];
  waterfall: WaterfallStep[];
  counterfactuals: CounterfactualExplanation[];
  assumptions: string[];
  limitations: string[];
  disclaimer: string;
}

export interface StressRadarAlert {
  id: string;
  date: CalendarDate;
  category:
    | "liquidity_shortage"
    | "buffer_breach"
    | "payout_delay"
    | "concentration_risk"
    | "installment_timing"
    | "reserve_depletion";
  severity: StressClassification;
  title: string;
  explanation: string;
  recommendedAction: string;
}
