import type {
  AffordabilityAssessment,
  ExpenseRecord,
  IncomeRecord,
  ObligationRecord,
  Paise,
  ScenarioSimulationResult,
  UserProfile,
} from "@flexicredit/shared-types";
import { computeAffordabilityAssessment } from "@flexicredit/financial-engine";
import { addDaysCalendar, getTodayIST } from "@flexicredit/utilities";
import { runDailyScenarioSimulation } from "./scenarios.js";

export interface DigitalTwinLevers {
  lostSourceName?: string | null;
  addedMonthlySecondaryIncomePaise: Paise;
  missedWorkingDaysPerMonth: number;
  dailyEarningsDeltaPct: number;
  unexpectedMedicalOrRepairPaise: Paise;
  fuelPriceDeltaPct: number;
  rentDeltaPaise: Paise;
  additionalBorrowingPrincipalPaise: Paise;
  earlyDebtPayoffPaise: Paise;
  monthlyExtraEmergencySavingsPaise: Paise;
  businessInvestmentPaise: Paise;
}

export interface DigitalTwinComparison {
  baselineAssessment: AffordabilityAssessment;
  twinAssessment: AffordabilityAssessment;
  baselineTimeline: ScenarioSimulationResult;
  twinTimeline: ScenarioSimulationResult;
  deltas: {
    installmentCapacityDiffPaise: Paise;
    affordablePrincipalDiffPaise: Paise;
    resilienceIndexDiff: number;
    minimumBalanceDiffPaise: Paise;
    shortfallDaysDiff: number;
  };
}

export const DEFAULT_TWIN_LEVERS: DigitalTwinLevers = {
  lostSourceName: null,
  addedMonthlySecondaryIncomePaise: 0,
  missedWorkingDaysPerMonth: 0,
  dailyEarningsDeltaPct: 0,
  unexpectedMedicalOrRepairPaise: 0,
  fuelPriceDeltaPct: 0,
  rentDeltaPaise: 0,
  additionalBorrowingPrincipalPaise: 0,
  earlyDebtPayoffPaise: 0,
  monthlyExtraEmergencySavingsPaise: 0,
  businessInvestmentPaise: 0,
};

/**
 * FlexiTwin: Applies hypothetical future shocks & improvements cleanly in-memory
 * without ever mutating the user's persisted synthetic transaction ledger.
 */
export function simulateDigitalTwin(
  profile: UserProfile,
  incomes: readonly IncomeRecord[],
  expenses: readonly ExpenseRecord[],
  obligations: readonly ObligationRecord[],
  levers: DigitalTwinLevers,
): DigitalTwinComparison {
  const baselineAssessment = computeAffordabilityAssessment({
    profile,
    incomes,
    expenses,
    obligations,
  });

  // Transform synthetic history into twin clone for hypothetical re-evaluation
  const earningsScale = Math.max(0.2, 1 + levers.dailyEarningsDeltaPct / 100) * Math.max(0.2, 1 - levers.missedWorkingDaysPerMonth / 30);

  let twinIncomes: IncomeRecord[] = incomes
    .filter((i) => !levers.lostSourceName || i.sourceName !== levers.lostSourceName)
    .map((i) => ({
      ...i,
      amountPaise: Math.round(i.amountPaise * earningsScale),
    }));

  // Inject new secondary income payouts across recent 3 months if specified
  if (levers.addedMonthlySecondaryIncomePaise > 0) {
    const today = getTodayIST();
    for (let m = 0; m < 3; m++) {
      twinIncomes = [
        ...twinIncomes,
        {
          id: `twin_sec_${m}`,
          uid: profile.uid,
          date: addDaysCalendar(today, -(m * 30 + 14)),
          amountPaise: levers.addedMonthlySecondaryIncomePaise,
          sourceType: "other_synthetic",
          sourceName: "Twin Secondary Source",
          description: "Hypothetical secondary income",
          isRecurring: true,
          isReimbursementOrTransfer: false,
          revision: 1,
          idempotencyKey: `twin_sec_${m}`,
          sourceDevice: "web",
          clientUpdatedAt: new Date().toISOString(),
          schemaVersion: "1.0.0",
        },
      ];
    }
  }

  const twinExpenses: ExpenseRecord[] = expenses.map((e) => {
    let amount = e.amountPaise;
    if (e.category === "fuel" || e.category === "business_cost") {
      amount = Math.round(amount * (1 + levers.fuelPriceDeltaPct / 100));
    }
    if (e.category === "housing") {
      amount = Math.max(0, amount + levers.rentDeltaPaise);
    }
    return { ...e, amountPaise: amount };
  });

  const twinObligations: ObligationRecord[] = obligations.map((o) => {
    if (levers.earlyDebtPayoffPaise <= 0) return o;
    const remaining = Math.max(0, o.remainingPrincipalPaise - levers.earlyDebtPayoffPaise);
    return {
      ...o,
      remainingPrincipalPaise: remaining,
      active: remaining > 0,
    };
  });

  const twinProfile: UserProfile = {
    ...profile,
    currentLiquidBalancePaise: Math.max(
      0,
      profile.currentLiquidBalancePaise -
        levers.earlyDebtPayoffPaise -
        levers.businessInvestmentPaise,
    ),
    emergencyFundBalancePaise:
      profile.emergencyFundBalancePaise + levers.monthlyExtraEmergencySavingsPaise * 3,
  };

  const twinAssessment = computeAffordabilityAssessment({
    profile: twinProfile,
    incomes: twinIncomes,
    expenses: twinExpenses,
    obligations: twinObligations,
  });

  const baselineTimeline = runDailyScenarioSimulation(profile, incomes, expenses, obligations, {
    name: "Current Trajectory",
    kind: "expected",
    incomeMultiplier: 1,
    expenseMultiplier: 1,
    missedWorkingDaysPerMonth: 0,
    payoutDelayDays: 0,
    emergencyShockPaise: 0,
    fuelOrBusinessCostDeltaPct: 0,
    rentDeltaPaise: 0,
    proposedLoanPrincipalPaise: 0,
    annualInterestBps: 1400,
    durationMonths: 12,
    installmentFrequency: "monthly",
    repaymentDayOffset: 5,
    minimumLiquidityBufferPaise: baselineAssessment.requiredEmergencyBufferPaise,
    horizonDays: 90,
    sameDayOrdering: "payout_before_repayment",
  });

  const twinTimeline = runDailyScenarioSimulation(twinProfile, twinIncomes, twinExpenses, twinObligations, {
    name: "Digital Twin Future",
    kind: "custom",
    incomeMultiplier: 1,
    expenseMultiplier: 1,
    missedWorkingDaysPerMonth: 0,
    payoutDelayDays: 0,
    emergencyShockPaise: levers.unexpectedMedicalOrRepairPaise,
    fuelOrBusinessCostDeltaPct: 0,
    rentDeltaPaise: 0,
    proposedLoanPrincipalPaise: levers.additionalBorrowingPrincipalPaise,
    annualInterestBps: 1400,
    durationMonths: 12,
    installmentFrequency: "fortnightly",
    repaymentDayOffset: 5,
    minimumLiquidityBufferPaise: twinAssessment.requiredEmergencyBufferPaise,
    horizonDays: 90,
    sameDayOrdering: "payout_before_repayment",
  });

  return {
    baselineAssessment,
    twinAssessment,
    baselineTimeline,
    twinTimeline,
    deltas: {
      installmentCapacityDiffPaise:
        twinAssessment.timelineVerifiedInstallmentPaise -
        baselineAssessment.timelineVerifiedInstallmentPaise,
      affordablePrincipalDiffPaise:
        twinAssessment.hypotheticalAffordablePrincipalPaise -
        baselineAssessment.hypotheticalAffordablePrincipalPaise,
      resilienceIndexDiff: twinAssessment.resilienceIndex - baselineAssessment.resilienceIndex,
      minimumBalanceDiffPaise: twinTimeline.minimumBalancePaise - baselineTimeline.minimumBalancePaise,
      shortfallDaysDiff: twinTimeline.shortfallDays - baselineTimeline.shortfallDays,
    },
  };
}
