import type {
  AffordabilityAssessment,
  GoalToCreditPlan,
  Paise,
} from "@flexicredit/shared-types";
import {
  calculateAffordablePrincipalPaise,
  calculatePeriodicInstallmentPaise,
  formatINR,
} from "@flexicredit/utilities";

export function buildGoalToCreditPlan(
  assessment: AffordabilityAssessment,
  goalTitle: string,
  targetAmountPaise: Paise,
  upfrontSavingsPaise: Paise = 0,
): GoalToCreditPlan {
  const netNeededPrincipal = Math.max(0, targetAmountPaise - upfrontSavingsPaise);
  const currentAffordablePrincipal = assessment.hypotheticalAffordablePrincipalPaise;
  const principalGapPaise = Math.max(0, netNeededPrincipal - currentAffordablePrincipal);
  const alreadySustainable = netNeededPrincipal <= currentAffordablePrincipal && currentAffordablePrincipal > 0;

  const durationMonths = assessment.suggestedDurationMonths || 12;
  const interestBps = assessment.assumedAnnualInterestBps || 1400;

  const targetInstallment = calculatePeriodicInstallmentPaise(
    netNeededPrincipal,
    interestBps,
    durationMonths,
    "monthly",
  );
  const installmentGap = Math.max(0, targetInstallment - assessment.timelineVerifiedInstallmentPaise);
  const safetyFactor = Math.max(0.25, assessment.safetyFactor);

  // Additional surplus needed = installmentGap / safetyFactor
  const surplusGapNeeded = Math.round(installmentGap / safetyFactor);
  const additionalMonthlyIncomeNeededPaise = Math.round(surplusGapNeeded / 0.95);
  const monthlyExpenseReductionNeededPaise = surplusGapNeeded;

  const bufferGap = Math.max(
    0,
    assessment.requiredEmergencyBufferPaise - assessment.availableLiquidityPaise,
  );

  // Check if extending duration up to 24 or 36 months closes the principal gap
  let suggestedExtendedMonths: number | null = null;
  if (!alreadySustainable && assessment.timelineVerifiedInstallmentPaise > 0) {
    for (const m of [18, 24, 30, 36]) {
      const cap = calculateAffordablePrincipalPaise(
        assessment.timelineVerifiedInstallmentPaise,
        interestBps,
        m,
        "monthly",
      );
      if (cap >= netNeededPrincipal) {
        suggestedExtendedMonths = m;
        break;
      }
    }
  }

  const higherUpfrontSavingsNeededPaise = upfrontSavingsPaise + principalGapPaise;

  const roadmapSteps: GoalToCreditPlan["roadmapSteps"] = [];
  if (alreadySustainable) {
    roadmapSteps.push({
      stepNumber: 1,
      title: "Goal fits within current conservative bounds",
      detail: `Simulated net principal (${formatINR(netNeededPrincipal)}) is within current hypothetical capacity (${formatINR(currentAffordablePrincipal)}).`,
    });
    roadmapSteps.push({
      stepNumber: 2,
      title: "Protect your 14-day emergency reserve",
      detail: `Maintain at least ${formatINR(assessment.requiredEmergencyBufferPaise)} in accessible savings while repaying.`,
    });
  } else {
    if (bufferGap > 0) {
      roadmapSteps.push({
        stepNumber: 1,
        title: "Close the emergency buffer gap first",
        detail: `Build an extra ${formatINR(bufferGap)} reserve to avoid payout-timing shortfalls.`,
      });
    }
    roadmapSteps.push({
      stepNumber: roadmapSteps.length + 1,
      title: "Bridge the monthly capacity gap",
      detail: `Either grow conservative monthly earnings by ~${formatINR(additionalMonthlyIncomeNeededPaise)} or trim non-essential/work costs by ~${formatINR(monthlyExpenseReductionNeededPaise)}.`,
    });
    if (suggestedExtendedMonths) {
      roadmapSteps.push({
        stepNumber: roadmapSteps.length + 1,
        title: `Consider a ${suggestedExtendedMonths}-month simulated duration`,
        detail: `Extending duration to ${suggestedExtendedMonths} months lowers the periodic installment into current surplus range (at higher total interest).`,
      });
    } else {
      roadmapSteps.push({
        stepNumber: roadmapSteps.length + 1,
        title: "Increase upfront goal savings",
        detail: `Accumulating ${formatINR(principalGapPaise)} in additional upfront savings reduces borrowed principal to a sustainable level.`,
      });
    }
  }

  return {
    goalTitle,
    targetPrincipalPaise: targetAmountPaise,
    upfrontSavingsPaise,
    currentAffordablePrincipalPaise: currentAffordablePrincipal,
    principalGapPaise,
    alreadySustainable,
    levers: {
      additionalMonthlyIncomeNeededPaise,
      monthlyExpenseReductionNeededPaise,
      additionalEmergencyBufferNeededPaise: bufferGap,
      suggestedExtendedMonths,
      higherUpfrontSavingsNeededPaise,
    },
    roadmapSteps,
    disclaimer:
      "This financial readiness roadmap is a conditional synthetic simulation, not a promise or guarantee of future credit approval.",
  };
}
