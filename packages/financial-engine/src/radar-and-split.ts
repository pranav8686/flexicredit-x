import type {
  AffordabilityAssessment,
  CalendarDate,
  Paise,
  StressRadarAlert,
} from "@flexicredit/shared-types";
import { addDaysCalendar, formatINR, getTodayIST } from "@flexicredit/utilities";

export function detectStressRadarAlerts(
  assessment: AffordabilityAssessment,
  asOfDate: CalendarDate = getTodayIST(),
): StressRadarAlert[] {
  const alerts: StressRadarAlert[] = [];

  if (assessment.stressClassification === "insufficient_data") {
    alerts.push({
      id: "radar_insufficient",
      date: asOfDate,
      category: "liquidity_shortage",
      severity: "insufficient_data",
      title: "More synthetic history needed",
      explanation: "Fewer than 30 days or 4 payout events are currently logged, limiting projection accuracy.",
      recommendedAction: "Load a curated synthetic demo profile or import 30+ days of sample payouts.",
    });
    return alerts;
  }

  if (assessment.availableLiquidityPaise < assessment.requiredEmergencyBufferPaise) {
    const gap = assessment.requiredEmergencyBufferPaise - assessment.availableLiquidityPaise;
    alerts.push({
      id: "radar_buffer_breach",
      date: addDaysCalendar(asOfDate, 3),
      category: "buffer_breach",
      severity: assessment.emergencyCoverageDays < 7 ? "high_projected_stress" : "caution",
      title: "Emergency cash buffer below 14-day target",
      explanation: `Current liquidity (${formatINR(assessment.availableLiquidityPaise)}) covers ~${assessment.emergencyCoverageDays} days of essentials, leaving a ${formatINR(gap)} buffer gap.`,
      recommendedAction: "Prioritize directing 5–10% of incoming payouts into emergency reserve before taking new installments.",
    });
  }

  if (assessment.reasonCodes.includes("PAYOUT_TIMING_MISMATCH")) {
    alerts.push({
      id: "radar_timing_mismatch",
      date: addDaysCalendar(asOfDate, 5),
      category: "installment_timing",
      severity: "caution",
      title: "Payout timing mismatch detected",
      explanation:
        "A hypothetical monthly installment on the 5th occurs before typical payout inflows, reducing safe capacity.",
      recommendedAction:
        "Use the Adaptive Repayment Optimizer to align installments with weekly or fortnightly payout dates.",
    });
  }

  if (assessment.volatility.hhiConcentration > 0.65) {
    alerts.push({
      id: "radar_concentration",
      date: addDaysCalendar(asOfDate, 10),
      category: "concentration_risk",
      severity: "monitor",
      title: "High reliance on a single income source",
      explanation: `Source concentration index is ${assessment.volatility.hhiConcentration.toFixed(2)}. A slowdown on one platform would strongly affect cash flow.`,
      recommendedAction: "Test losing your primary source in FlexiTwin to evaluate buffer resilience.",
    });
  }

  if (assessment.availableConservativeSurplusPaise <= 0) {
    alerts.push({
      id: "radar_negative_surplus",
      date: addDaysCalendar(asOfDate, 1),
      category: "liquidity_shortage",
      severity: "high_projected_stress",
      title: "No positive conservative repayment surplus",
      explanation:
        "Under conservative P25 earnings, essential expenses and existing obligations fully absorb usable cash flow.",
      recommendedAction:
        "Use Goal-to-Credit to explore expense reductions, emergency savings, or secondary earnings before simulating credit.",
    });
  }

  if (alerts.length === 0) {
    alerts.push({
      id: "radar_clear",
      date: addDaysCalendar(asOfDate, 7),
      category: "liquidity_shortage",
      severity: "no_projected_issue",
      title: "Cash buffer and payout cadence look balanced",
      explanation: "No immediate liquidity shortfall is projected under current conservative assumptions.",
      recommendedAction: "Keep logging payouts and test an adverse shock scenario periodically.",
    });
  }

  return alerts;
}

export interface FlexiSplitAllocation {
  payoutPaise: Paise;
  buckets: Array<{
    key: "essentials" | "obligations" | "emergency_savings" | "repayment_reserve" | "goals" | "discretionary";
    label: string;
    percentage: number;
    amountPaise: Paise;
  }>;
  totalPercentage: number;
  totalAllocatedPaise: Paise;
  valid: boolean;
  validationError?: string;
}

export function computeFlexiSplit(
  payoutPaise: Paise,
  percentages: {
    essentials: number;
    obligations: number;
    emergency_savings: number;
    repayment_reserve: number;
    goals: number;
    discretionary: number;
  },
): FlexiSplitAllocation {
  const entries: Array<{
    key: keyof typeof percentages;
    label: string;
    pct: number;
  }> = [
    { key: "essentials", label: "Essential Expenses", pct: percentages.essentials },
    { key: "obligations", label: "Existing Obligations", pct: percentages.obligations },
    { key: "emergency_savings", label: "Emergency Savings", pct: percentages.emergency_savings },
    { key: "repayment_reserve", label: "Future Repayment Reserve", pct: percentages.repayment_reserve },
    { key: "goals", label: "Financial Goals", pct: percentages.goals },
    { key: "discretionary", label: "Discretionary Spending", pct: percentages.discretionary },
  ];

  const totalPercentage = entries.reduce((sum, e) => sum + e.pct, 0);
  const hasNegative = entries.some((e) => e.pct < 0);
  const valid = !hasNegative && totalPercentage <= 100 && payoutPaise >= 0;

  let allocatedSoFar = 0;
  const buckets = entries.map((e, idx) => {
    const raw = Math.round((payoutPaise * e.pct) / 100);
    const amountPaise =
      idx === entries.length - 1 && totalPercentage === 100
        ? Math.max(0, payoutPaise - allocatedSoFar)
        : raw;
    allocatedSoFar += amountPaise;
    return {
      key: e.key,
      label: e.label,
      percentage: e.pct,
      amountPaise,
    };
  });

  return {
    payoutPaise,
    buckets,
    totalPercentage,
    totalAllocatedPaise: allocatedSoFar,
    valid,
    validationError: !valid
      ? hasNegative
        ? "Allocation percentages cannot be negative."
        : `Total allocation (${totalPercentage}%) exceeds 100% of available payout.`
      : undefined,
  };
}
