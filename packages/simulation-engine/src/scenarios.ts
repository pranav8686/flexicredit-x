import type {
  CalendarDate,
  DailySimulationPoint,
  ExpenseRecord,
  IncomeRecord,
  ObligationRecord,
  Paise,
  RepaymentFrequency,
  ScenarioParameters,
  ScenarioSimulationResult,
  StressClassification,
  UserProfile,
} from "@flexicredit/shared-types";
import {
  addDaysCalendar,
  buildAmortizationSchedule,
  getDayOfWeekUTC,
  getTodayIST,
  totalInstallmentsForDuration,
} from "@flexicredit/utilities";

export function isRepaymentDueOnDay(
  dayIndex: number,
  date: CalendarDate,
  frequency: RepaymentFrequency,
  repaymentDayOffset: number,
): boolean {
  if (dayIndex === 0) return false;
  if (frequency === "weekly") {
    return getDayOfWeekUTC(date) === ((repaymentDayOffset % 7) + 7) % 7;
  }
  if (frequency === "fortnightly" || frequency === "payout_aligned") {
    return dayIndex % 14 === ((repaymentDayOffset % 14) || 14);
  }
  const dayOfMonth = Number(date.slice(8, 10));
  const clampedTarget = Math.max(1, Math.min(28, repaymentDayOffset));
  return dayOfMonth === clampedTarget;
}

/**
 * Extracts a repeating daily seasonal pattern from the user's historical transactions
 * (zero-income days preserved!) to project realistic irregular payout timing forward.
 */
export function buildHistoricalDailyPattern(
  incomes: readonly IncomeRecord[],
  expenses: readonly ExpenseRecord[],
  horizonDays: number,
): {
  dailyIncomePattern: Paise[];
  dailyEssentialAndBusinessPattern: Paise[];
  dailyHistoricalObligationPattern: Paise[];
} {
  const activeIncomes = incomes.filter((i) => !i.deleted && !i.isReimbursementOrTransfer);
  const activeExpenses = expenses.filter((e) => !e.deleted && e.nature !== "transfer");
  const allDates = [...activeIncomes.map((i) => i.date), ...activeExpenses.map((e) => e.date)].sort();

  if (allDates.length === 0) {
    return {
      dailyIncomePattern: new Array<Paise>(horizonDays).fill(0),
      dailyEssentialAndBusinessPattern: new Array<Paise>(horizonDays).fill(0),
      dailyHistoricalObligationPattern: new Array<Paise>(horizonDays).fill(0),
    };
  }

  const endDate = allDates[allDates.length - 1]!;
  const lookbackDays = 90;
  const startDate = addDaysCalendar(endDate, -(lookbackDays - 1));

  const incByDay = new Array<Paise>(lookbackDays).fill(0);
  const expByDay = new Array<Paise>(lookbackDays).fill(0);
  const obByDay = new Array<Paise>(lookbackDays).fill(0);

  const dayIndexMap = new Map<CalendarDate, number>();
  for (let i = 0; i < lookbackDays; i++) {
    dayIndexMap.set(addDaysCalendar(startDate, i), i);
  }

  for (const inc of activeIncomes) {
    const idx = dayIndexMap.get(inc.date);
    if (idx !== undefined) incByDay[idx]! += inc.amountPaise;
  }
  for (const exp of activeExpenses) {
    const idx = dayIndexMap.get(exp.date);
    if (idx === undefined) continue;
    if (exp.nature === "obligation" || exp.category === "existing_emi") {
      obByDay[idx]! += exp.amountPaise;
    } else {
      expByDay[idx]! += exp.amountPaise;
    }
  }

  const dailyIncomePattern = new Array<Paise>(horizonDays).fill(0);
  const dailyEssentialAndBusinessPattern = new Array<Paise>(horizonDays).fill(0);
  const dailyHistoricalObligationPattern = new Array<Paise>(horizonDays).fill(0);

  for (let d = 0; d < horizonDays; d++) {
    const srcIdx = d % lookbackDays;
    dailyIncomePattern[d] = incByDay[srcIdx] ?? 0;
    dailyEssentialAndBusinessPattern[d] = expByDay[srcIdx] ?? 0;
    dailyHistoricalObligationPattern[d] = obByDay[srcIdx] ?? 0;
  }

  return {
    dailyIncomePattern,
    dailyEssentialAndBusinessPattern,
    dailyHistoricalObligationPattern,
  };
}

export function runDailyScenarioSimulation(
  profile: UserProfile,
  incomes: readonly IncomeRecord[],
  expenses: readonly ExpenseRecord[],
  obligations: readonly ObligationRecord[],
  params: ScenarioParameters,
  startDate: CalendarDate = getTodayIST(),
): ScenarioSimulationResult {
  const horizonDays = Math.max(14, params.horizonDays);
  const pattern = buildHistoricalDailyPattern(incomes, expenses, horizonDays);

  const installmentCount = totalInstallmentsForDuration(params.durationMonths, params.installmentFrequency);
  const schedule = buildAmortizationSchedule(
    params.proposedLoanPrincipalPaise,
    params.annualInterestBps,
    installmentCount,
    params.installmentFrequency,
  );

  // Build shifted/stressed daily income array respecting payoutDelayDays and missedWorkingDaysPerMonth
  const adjustedIncome = new Array<Paise>(horizonDays).fill(0);
  for (let d = 0; d < horizonDays; d++) {
    const baseInc = pattern.dailyIncomePattern[d] ?? 0;
    if (baseInc <= 0) continue;

    // Deterministic missed working days spread across each 30-day block
    const dayInMonth = d % 30;
    const missedInterval =
      params.missedWorkingDaysPerMonth > 0
        ? Math.max(1, Math.floor(30 / params.missedWorkingDaysPerMonth))
        : 999;
    if (params.missedWorkingDaysPerMonth > 0 && dayInMonth % missedInterval === 2 && dayInMonth / missedInterval < params.missedWorkingDaysPerMonth) {
      continue;
    }

    const targetIdx = d + Math.max(0, params.payoutDelayDays);
    if (targetIdx < horizonDays) {
      adjustedIncome[targetIdx]! += Math.round(baseInc * params.incomeMultiplier);
    }
  }

  const activeObs = obligations.filter((o) => o.active);
  const hasExplicitObs = pattern.dailyHistoricalObligationPattern.some((v) => v > 0);

  let balance = profile.currentLiquidBalancePaise;
  let minimumBalancePaise = balance;
  let totalShortfallPaise = 0;
  let shortfallDays = 0;
  let bufferBreachDays = 0;
  let missedInstallmentsCount = 0;
  let nextScheduleIdx = 0;

  const timeline: DailySimulationPoint[] = [];

  for (let d = 0; d < horizonDays; d++) {
    const date = addDaysCalendar(startDate, d);
    const openingBalancePaise = balance;
    const incomeReceivedPaise = adjustedIncome[d] ?? 0;

    const baseExp = pattern.dailyEssentialAndBusinessPattern[d] ?? 0;
    const fuelAdjust = 1 + params.fuelOrBusinessCostDeltaPct / 100;
    let essentialAndBusinessExpensePaise = Math.round(baseExp * params.expenseMultiplier * fuelAdjust);

    // Apply rent delta on 1st of month
    if (Number(date.slice(8, 10)) === 1 && params.rentDeltaPaise !== 0) {
      essentialAndBusinessExpensePaise = Math.max(0, essentialAndBusinessExpensePaise + params.rentDeltaPaise);
    }

    // Apply emergency shock on configured day offset (default day 18)
    const shockDay = params.emergencyShockDayOffset ?? 18;
    if (d === shockDay && params.emergencyShockPaise > 0) {
      essentialAndBusinessExpensePaise += params.emergencyShockPaise;
    }

    let existingObligationPaise = hasExplicitObs ? (pattern.dailyHistoricalObligationPattern[d] ?? 0) : 0;
    if (!hasExplicitObs) {
      for (const ob of activeObs) {
        if (isRepaymentDueOnDay(d, date, ob.frequency, ob.dueDayOfMonthOrWeek)) {
          existingObligationPaise += ob.monthlyOrPeriodicAmountPaise;
        }
      }
    }

    let proposedRepaymentPaise = 0;
    if (
      params.proposedLoanPrincipalPaise > 0 &&
      nextScheduleIdx < schedule.rows.length &&
      isRepaymentDueOnDay(d, date, params.installmentFrequency, params.repaymentDayOffset)
    ) {
      proposedRepaymentPaise = schedule.rows[nextScheduleIdx]?.paymentPaise ?? 0;
      nextScheduleIdx += 1;
    }

    // Event ordering convention sensitivity check
    let missedInstallment = false;
    if (params.sameDayOrdering === "repayment_before_payout") {
      const prePayoutBal = openingBalancePaise - proposedRepaymentPaise - existingObligationPaise;
      if (proposedRepaymentPaise > 0 && prePayoutBal < 0) {
        missedInstallment = true;
      }
    }

    const closingBalancePaise =
      openingBalancePaise +
      incomeReceivedPaise -
      essentialAndBusinessExpensePaise -
      existingObligationPaise -
      proposedRepaymentPaise;

    if (params.sameDayOrdering === "payout_before_repayment" && proposedRepaymentPaise > 0 && closingBalancePaise < 0) {
      missedInstallment = true;
    }

    if (missedInstallment) missedInstallmentsCount += 1;

    const bufferBreached = closingBalancePaise < params.minimumLiquidityBufferPaise;
    if (bufferBreached) bufferBreachDays += 1;

    const shortfallPaise = closingBalancePaise < 0 ? Math.abs(closingBalancePaise) : 0;
    if (shortfallPaise > 0) {
      shortfallDays += 1;
      totalShortfallPaise += shortfallPaise;
    }

    if (closingBalancePaise < minimumBalancePaise) {
      minimumBalancePaise = closingBalancePaise;
    }

    balance = closingBalancePaise;
    timeline.push({
      dayIndex: d,
      date,
      openingBalancePaise,
      incomeReceivedPaise,
      essentialAndBusinessExpensePaise,
      existingObligationPaise,
      proposedRepaymentPaise,
      closingBalancePaise,
      bufferBreached,
      shortfallPaise,
      missedInstallment,
    });
  }

  let stressClassification: StressClassification = "no_projected_issue";
  if (shortfallDays > 0 || missedInstallmentsCount > 0) {
    stressClassification = "high_projected_stress";
  } else if (bufferBreachDays > 5) {
    stressClassification = "caution";
  } else if (bufferBreachDays > 0) {
    stressClassification = "monitor";
  }

  return {
    kind: params.kind,
    name: params.name,
    installmentAmountPaise: schedule.nominalInstallmentPaise,
    totalPrincipalPaise: params.proposedLoanPrincipalPaise,
    totalInterestPaise: schedule.totalInterestPaise,
    totalRepaymentPaise: schedule.totalRepaymentPaise,
    minimumBalancePaise,
    endingBalancePaise: balance,
    totalShortfallPaise,
    shortfallDays,
    bufferBreachDays,
    missedInstallmentsCount,
    stressClassification,
    timeline,
  };
}

export function runThreeScenarioSuite(
  profile: UserProfile,
  incomes: readonly IncomeRecord[],
  expenses: readonly ExpenseRecord[],
  obligations: readonly ObligationRecord[],
  baseRequest: {
    proposedLoanPrincipalPaise: Paise;
    annualInterestBps: number;
    durationMonths: number;
    installmentFrequency: RepaymentFrequency;
    repaymentDayOffset: number;
    minimumLiquidityBufferPaise: Paise;
    horizonDays?: number;
    sameDayOrdering?: "payout_before_repayment" | "repayment_before_payout";
    adverseOverrides?: Partial<ScenarioParameters>;
  },
  startDate?: CalendarDate,
): {
  optimistic: ScenarioSimulationResult;
  expected: ScenarioSimulationResult;
  adverse: ScenarioSimulationResult;
} {
  const horizonDays = baseRequest.horizonDays ?? 90;
  const sameDayOrdering = baseRequest.sameDayOrdering ?? "payout_before_repayment";

  const shared = {
    proposedLoanPrincipalPaise: baseRequest.proposedLoanPrincipalPaise,
    annualInterestBps: baseRequest.annualInterestBps,
    durationMonths: baseRequest.durationMonths,
    installmentFrequency: baseRequest.installmentFrequency,
    repaymentDayOffset: baseRequest.repaymentDayOffset,
    minimumLiquidityBufferPaise: baseRequest.minimumLiquidityBufferPaise,
    horizonDays,
    sameDayOrdering,
  };

  const optimistic = runDailyScenarioSimulation(
    profile,
    incomes,
    expenses,
    obligations,
    {
      ...shared,
      name: "Scenario A: Optimistic",
      kind: "optimistic",
      incomeMultiplier: 1.15,
      expenseMultiplier: 0.96,
      missedWorkingDaysPerMonth: 0,
      payoutDelayDays: 0,
      emergencyShockPaise: 0,
      fuelOrBusinessCostDeltaPct: 0,
      rentDeltaPaise: 0,
    },
    startDate,
  );

  const expected = runDailyScenarioSimulation(
    profile,
    incomes,
    expenses,
    obligations,
    {
      ...shared,
      name: "Scenario B: Expected",
      kind: "expected",
      incomeMultiplier: 1.0,
      expenseMultiplier: 1.0,
      missedWorkingDaysPerMonth: 1,
      payoutDelayDays: 0,
      emergencyShockPaise: 0,
      fuelOrBusinessCostDeltaPct: 0,
      rentDeltaPaise: 0,
    },
    startDate,
  );

  const adverse = runDailyScenarioSimulation(
    profile,
    incomes,
    expenses,
    obligations,
    {
      ...shared,
      name: "Scenario C: Adverse",
      kind: "adverse",
      incomeMultiplier: 0.78,
      expenseMultiplier: 1.12,
      missedWorkingDaysPerMonth: 4,
      payoutDelayDays: 3,
      emergencyShockPaise: 250_000, // ₹2,500 emergency shock
      fuelOrBusinessCostDeltaPct: 8,
      rentDeltaPaise: 0,
      ...baseRequest.adverseOverrides,
    },
    startDate,
  );

  return { optimistic, expected, adverse };
}
