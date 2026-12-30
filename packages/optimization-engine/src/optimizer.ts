import type {
  AffordabilityAssessment,
  ExpenseRecord,
  IncomeRecord,
  ObligationRecord,
  OptimizationResult,
  Paise,
  RepaymentCandidate,
  RepaymentFrequency,
  UserProfile,
} from "@flexicredit/shared-types";
import { runDailyScenarioSimulation } from "@flexicredit/simulation-engine";
import {
  calculateAffordablePrincipalPaise,
  calculatePeriodicInstallmentPaise,
  clamp,
  getDayOfWeekUTC,
  totalInstallmentsForDuration,
} from "@flexicredit/utilities";

export interface OptimizationConstraints {
  requestedPrincipalPaise: Paise;
  annualInterestBps: number;
  candidateDurationsMonths?: number[];
  maxInstallmentMonthlyEquivalentPaise?: Paise;
  minimumLiquidityFloorPaise?: Paise;
  maxAllowedShortfallDays?: number;
  horizonDays?: number;
}

/**
 * Infers the worker's highest-frequency payout weekday (0..6) and dominant month day (1..28)
 * so payout-aligned schedules sit directly after typical cash inflows.
 */
function inferPreferredPayoutTiming(incomes: readonly IncomeRecord[]): {
  bestWeekday: number;
  bestMonthDay: number;
} {
  const weekdayTotals = new Array<number>(7).fill(0);
  const monthDayTotals = new Array<number>(29).fill(0);

  for (const inc of incomes) {
    if (inc.deleted || inc.isReimbursementOrTransfer || inc.amountPaise <= 0) continue;
    const dow = getDayOfWeekUTC(inc.date);
    weekdayTotals[dow] = (weekdayTotals[dow] ?? 0) + inc.amountPaise;
    const dom = Math.min(28, Number(inc.date.slice(8, 10)));
    monthDayTotals[dom] = (monthDayTotals[dom] ?? 0) + inc.amountPaise;
  }

  let bestWeekday = 1; // Monday default (1 day after Sunday payouts)
  let maxW = -1;
  weekdayTotals.forEach((total, dow) => {
    if (total > maxW) {
      maxW = total;
      bestWeekday = (dow + 1) % 7; // schedule 1 day after highest payout weekday
    }
  });

  let bestMonthDay = 7;
  let maxD = -1;
  monthDayTotals.forEach((total, dom) => {
    if (dom >= 1 && total > maxD) {
      maxD = total;
      bestMonthDay = Math.min(28, dom + 1);
    }
  });

  return { bestWeekday, bestMonthDay };
}

export function optimizeRepaymentSchedules(
  profile: UserProfile,
  incomes: readonly IncomeRecord[],
  expenses: readonly ExpenseRecord[],
  obligations: readonly ObligationRecord[],
  assessment: AffordabilityAssessment,
  constraints: OptimizationConstraints,
): OptimizationResult {
  if (constraints.requestedPrincipalPaise <= 0 || assessment.volatility.classification === "insufficient_information") {
    return {
      requestedPrincipalPaise: constraints.requestedPrincipalPaise,
      annualInterestBps: constraints.annualInterestBps,
      feasibleCount: 0,
      evaluatedCount: 0,
      candidates: [],
      paretoFrontier: [],
      recommendedByGoal: {},
      infeasibilityExplanation:
        assessment.volatility.classification === "insufficient_information"
          ? "Insufficient synthetic transaction history (need at least 30 days and 4 payout events) to verify schedule feasibility."
          : "Requested hypothetical principal must be greater than ₹0.",
    };
  }

  const durations = constraints.candidateDurationsMonths ?? [6, 9, 12, 18, 24];
  const horizonDays = constraints.horizonDays ?? 90;
  const maxAllowedShortfallDays = constraints.maxAllowedShortfallDays ?? 0;
  const minimumLiquidityFloor = constraints.minimumLiquidityFloorPaise ?? 0;
  const maxMonthlyCap =
    constraints.maxInstallmentMonthlyEquivalentPaise ??
    Math.max(0, assessment.availableConservativeSurplusPaise);

  const { bestWeekday, bestMonthDay } = inferPreferredPayoutTiming(incomes);

  const configs: Array<{ frequency: RepaymentFrequency; offset: number }> = [
    { frequency: "weekly", offset: bestWeekday },
    { frequency: "fortnightly", offset: 7 },
    { frequency: "payout_aligned", offset: 14 },
    { frequency: "monthly", offset: 5 },
    { frequency: "monthly", offset: bestMonthDay },
    { frequency: "monthly", offset: 15 },
  ];

  const candidates: RepaymentCandidate[] = [];

  for (const durationMonths of durations) {
    for (const cfg of configs) {
      const count = totalInstallmentsForDuration(durationMonths, cfg.frequency);
      const installmentPaise = calculatePeriodicInstallmentPaise(
        constraints.requestedPrincipalPaise,
        constraints.annualInterestBps,
        count,
        cfg.frequency,
      );

      // Monthly equivalent cash burden
      const monthlyEquivalent = Math.round((installmentPaise * count) / durationMonths);

      const sim = runDailyScenarioSimulation(profile, incomes, expenses, obligations, {
        name: `${cfg.frequency}_${durationMonths}m`,
        kind: "expected",
        incomeMultiplier: 1,
        expenseMultiplier: 1,
        missedWorkingDaysPerMonth: 1,
        payoutDelayDays: 0,
        emergencyShockPaise: 0,
        fuelOrBusinessCostDeltaPct: 0,
        rentDeltaPaise: 0,
        proposedLoanPrincipalPaise: constraints.requestedPrincipalPaise,
        annualInterestBps: constraints.annualInterestBps,
        durationMonths,
        installmentFrequency: cfg.frequency,
        repaymentDayOffset: cfg.offset,
        minimumLiquidityBufferPaise: assessment.requiredEmergencyBufferPaise,
        horizonDays,
        sameDayOrdering: "payout_before_repayment",
      });

      const rejectionReasons: string[] = [];
      if (monthlyEquivalent > maxMonthlyCap) {
        rejectionReasons.push("Exceeds conservative monthly surplus protection limit.");
      }
      if (sim.shortfallDays > maxAllowedShortfallDays) {
        rejectionReasons.push(`Projects ${sim.shortfallDays} cash-shortfall day(s) under expected timing.`);
      }
      if (sim.minimumBalancePaise < minimumLiquidityFloor) {
        rejectionReasons.push("Breaches minimum liquidity floor.");
      }
      if (sim.missedInstallmentsCount > 0) {
        rejectionReasons.push(`Projects ${sim.missedInstallmentsCount} missed installment event(s).`);
      }

      const feasible = rejectionReasons.length === 0;
      const bufferHeadroomRatio =
        assessment.requiredEmergencyBufferPaise > 0
          ? sim.minimumBalancePaise / assessment.requiredEmergencyBufferPaise
          : 1;
      const resilienceScore = Math.round(
        clamp(
          70 +
            clamp(bufferHeadroomRatio * 20, -40, 25) -
            sim.shortfallDays * 15 -
            sim.bufferBreachDays * 2,
          0,
          100,
        ),
      );

      candidates.push({
        id: `${cfg.frequency}_d${cfg.offset}_m${durationMonths}`,
        frequency: cfg.frequency,
        repaymentDayOffset: cfg.offset,
        durationMonths,
        installmentPaise,
        totalInterestPaise: sim.totalInterestPaise,
        totalRepaymentPaise: sim.totalRepaymentPaise,
        minimumBalancePaise: sim.minimumBalancePaise,
        shortfallDays: sim.shortfallDays,
        bufferBreachDays: sim.bufferBreachDays,
        resilienceScore,
        feasible,
        rejectionReasons,
        paretoOptimal: false,
        badges: [],
      });
    }
  }

  const feasible = candidates.filter((c) => c.feasible);
  if (feasible.length === 0) {
    const maxAffordable = calculateAffordablePrincipalPaise(
      assessment.timelineVerifiedInstallmentPaise,
      constraints.annualInterestBps,
      Math.max(...durations),
      "monthly",
    );
    return {
      requestedPrincipalPaise: constraints.requestedPrincipalPaise,
      annualInterestBps: constraints.annualInterestBps,
      feasibleCount: 0,
      evaluatedCount: candidates.length,
      candidates,
      paretoFrontier: [],
      recommendedByGoal: {},
      infeasibilityExplanation:
        maxAffordable > 0
          ? `No tested schedule satisfies liquidity and essential-expense protection for this requested principal. Maximum simulated affordable principal up to ${Math.max(...durations)} months is approximately ₹${Math.round(maxAffordable / 100).toLocaleString("en-IN")}.`
          : "No feasible schedule exists because conservative cash surplus after essentials and existing obligations is currently zero or negative.",
    };
  }

  // Non-dominated Pareto frontier minimizing (totalInterestPaise, durationMonths, -resilienceScore, bufferBreachDays)
  const paretoFrontier: RepaymentCandidate[] = [];
  for (const a of feasible) {
    const dominated = feasible.some(
      (b) =>
        b.id !== a.id &&
        b.totalInterestPaise <= a.totalInterestPaise &&
        b.durationMonths <= a.durationMonths &&
        b.resilienceScore >= a.resilienceScore &&
        (b.totalInterestPaise < a.totalInterestPaise ||
          b.durationMonths < a.durationMonths ||
          b.resilienceScore > a.resilienceScore),
    );
    if (!dominated) {
      a.paretoOptimal = true;
      paretoFrontier.push(a);
    }
  }

  const lowestStress = [...feasible].sort(
    (a, b) => b.resilienceScore - a.resilienceScore || b.minimumBalancePaise - a.minimumBalancePaise,
  )[0];
  const lowestCost = [...feasible].sort((a, b) => a.totalInterestPaise - b.totalInterestPaise)[0];
  const fastest = [...feasible].sort(
    (a, b) => a.durationMonths - b.durationMonths || b.resilienceScore - a.resilienceScore,
  )[0];
  const bestPayoutAligned = [...feasible]
    .filter((c) => c.frequency === "weekly" || c.frequency === "fortnightly" || c.frequency === "payout_aligned")
    .sort((a, b) => b.resilienceScore - a.resilienceScore)[0];
  const balanced = [...paretoFrontier].sort(
    (a, b) =>
      b.resilienceScore - a.resilienceScore * 0.8 + (a.totalInterestPaise - b.totalInterestPaise) / 100_000,
  )[0] ?? lowestStress;

  if (lowestStress) lowestStress.badges.push("lowest_stress");
  if (lowestCost) lowestCost.badges.push("lowest_cost");
  if (fastest) fastest.badges.push("fastest_repayment");
  if (bestPayoutAligned) bestPayoutAligned.badges.push("best_payout_aligned");
  if (balanced) balanced.badges.push("balanced");

  return {
    requestedPrincipalPaise: constraints.requestedPrincipalPaise,
    annualInterestBps: constraints.annualInterestBps,
    feasibleCount: feasible.length,
    evaluatedCount: candidates.length,
    candidates,
    paretoFrontier,
    recommendedByGoal: {
      lowestStress,
      lowestCost,
      fastest,
      bestPayoutAligned,
      balanced,
    },
  };
}
