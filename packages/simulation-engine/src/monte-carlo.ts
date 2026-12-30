import type {
  CalendarDate,
  ExpenseRecord,
  IncomeRecord,
  MonteCarloConfig,
  MonteCarloResult,
  ObligationRecord,
  Paise,
  UserProfile,
} from "@flexicredit/shared-types";
import {
  addDaysCalendar,
  createSeededRng,
  getTodayIST,
  mean,
  percentile,
  randomIntInclusive,
} from "@flexicredit/utilities";
import { buildHistoricalDailyPattern, isRepaymentDueOnDay } from "./scenarios.js";

/**
 * Flexi Probability Lab:
 * Seeded Circular Block Bootstrap Monte Carlo simulator.
 * Preserves temporal correlation of dry spells and weekend earning clusters.
 */
export function runMonteCarloSimulation(
  profile: UserProfile,
  incomes: readonly IncomeRecord[],
  expenses: readonly ExpenseRecord[],
  obligations: readonly ObligationRecord[],
  config: MonteCarloConfig,
  startDate: CalendarDate = getTodayIST(),
): MonteCarloResult {
  const t0 = Date.now();
  const rng = createSeededRng(config.seed);

  const horizonDays = Math.max(14, Math.min(365, config.horizonDays));
  const iterations = Math.max(50, Math.min(10_000, config.iterations));
  const blockSize = Math.max(1, Math.min(14, config.blockSizeDays));

  const pattern = buildHistoricalDailyPattern(incomes, expenses, 90);
  const histLen = 90;
  const activeObs = obligations.filter((o) => o.active);
  const hasExplicitObs = pattern.dailyHistoricalObligationPattern.some((v) => v > 0);

  // Store daily balances across paths: day -> array of balances
  const balancesByDay: Paise[][] = Array.from({ length: horizonDays }, () => new Array<Paise>(iterations));
  const minBalances = new Array<Paise>(iterations).fill(0);
  const endingBalances = new Array<Paise>(iterations).fill(0);
  const stressDaysPerPath = new Array<number>(iterations).fill(0);
  let shortfallPaths = 0;
  let bufferBreachPaths = 0;

  for (let iter = 0; iter < iterations; iter++) {
    let balance = profile.currentLiquidBalancePaise;
    let minBal = balance;
    let pathShortfall = false;
    let pathBufferBreach = false;
    let pathStressDays = 0;

    // Sample blocks until horizon is covered
    const sampledIncome = new Array<Paise>(horizonDays).fill(0);
    const sampledExpense = new Array<Paise>(horizonDays).fill(0);

    let d = 0;
    while (d < horizonDays) {
      const startIdx = randomIntInclusive(rng, 0, histLen - 1);
      for (let b = 0; b < blockSize && d < horizonDays; b++, d++) {
        const src = (startIdx + b) % histLen;
        let inc = pattern.dailyIncomePattern[src] ?? 0;
        const exp = pattern.dailyEssentialAndBusinessPattern[src] ?? 0;

        // Payout delay shock
        if (inc > 0 && rng() < config.payoutDelayProbability) {
          const delay = randomIntInclusive(rng, 1, Math.max(1, config.maxPayoutDelayDays));
          if (d + delay < horizonDays) {
            sampledIncome[d + delay]! += inc;
          }
          inc = 0;
        }
        sampledIncome[d]! += inc;
        sampledExpense[d]! += exp;

        // Emergency expense shock draw (monthly rate converted to daily Bernoulli)
        const dailyShockProb = config.expenseShockProbabilityPerMonth / 30;
        if (rng() < dailyShockProb) {
          const shockScale = 0.6 + rng() * 0.8;
          sampledExpense[d]! += Math.round(config.expenseShockMeanPaise * shockScale);
        }
      }
    }

    for (let day = 0; day < horizonDays; day++) {
      const date = addDaysCalendar(startDate, day);
      let obligationDue = hasExplicitObs ? (pattern.dailyHistoricalObligationPattern[day % histLen] ?? 0) : 0;
      if (!hasExplicitObs) {
        for (const ob of activeObs) {
          if (isRepaymentDueOnDay(day, date, ob.frequency, ob.dueDayOfMonthOrWeek)) {
            obligationDue += ob.monthlyOrPeriodicAmountPaise;
          }
        }
      }

      let proposedRepayment = 0;
      if (
        config.proposedInstallmentPaise > 0 &&
        isRepaymentDueOnDay(day, date, config.installmentFrequency, config.repaymentDayOffset)
      ) {
        proposedRepayment = config.proposedInstallmentPaise;
      }

      balance = balance + (sampledIncome[day] ?? 0) - (sampledExpense[day] ?? 0) - obligationDue - proposedRepayment;
      balancesByDay[day]![iter] = balance;

      if (balance < minBal) minBal = balance;
      if (balance < config.minimumLiquidityBufferPaise) {
        pathBufferBreach = true;
      }
      if (balance < 0) {
        pathShortfall = true;
        pathStressDays += 1;
      }
    }

    minBalances[iter] = minBal;
    endingBalances[iter] = balance;
    stressDaysPerPath[iter] = pathStressDays;
    if (pathShortfall) shortfallPaths += 1;
    if (pathBufferBreach) bufferBreachPaths += 1;
  }

  const sortedMins = [...minBalances].sort((a, b) => a - b);
  const sortedEnds = [...endingBalances].sort((a, b) => a - b);

  const dailyPercentileBands = balancesByDay.map((arr, dayIndex) => {
    const sorted = [...arr].sort((a, b) => a - b);
    return {
      dayIndex,
      date: addDaysCalendar(startDate, dayIndex),
      p10BalancePaise: Math.round(percentile(sorted, 0.1)),
      p25BalancePaise: Math.round(percentile(sorted, 0.25)),
      p50BalancePaise: Math.round(percentile(sorted, 0.5)),
      p75BalancePaise: Math.round(percentile(sorted, 0.75)),
      p90BalancePaise: Math.round(percentile(sorted, 0.9)),
    };
  });

  const p5Min = Math.round(percentile(sortedMins, 0.05));
  const p95DownsideExposurePaise = p5Min < 0 ? Math.abs(p5Min) : 0;

  return {
    seed: config.seed,
    iterations,
    horizonDays,
    durationMs: Date.now() - t0,
    shortfallPathFrequencyPct: Number(((shortfallPaths / iterations) * 100).toFixed(2)),
    bufferBreachPathFrequencyPct: Number(((bufferBreachPaths / iterations) * 100).toFixed(2)),
    expectedMinimumBalancePaise: Math.round(mean(minBalances)),
    p10MinimumBalancePaise: Math.round(percentile(sortedMins, 0.1)),
    p50EndingBalancePaise: Math.round(percentile(sortedEnds, 0.5)),
    p95DownsideExposurePaise,
    meanStressDays: Number(mean(stressDaysPerPath).toFixed(2)),
    dailyPercentileBands,
    assumptions: [
      `Circular block bootstrap (block size ${blockSize} days) preserving weekday/weekend earning correlation.`,
      `Payout delay probability ${(config.payoutDelayProbability * 100).toFixed(0)}% up to ${config.maxPayoutDelayDays} days.`,
      `Deterministic seed ${config.seed} ensures identical outputs for identical parameters.`,
    ],
    disclaimer:
      "Simulated shortfall frequency reflects cash-flow stress under bootstrapped synthetic history. It is NOT an empirically calibrated probability of loan default.",
  };
}
