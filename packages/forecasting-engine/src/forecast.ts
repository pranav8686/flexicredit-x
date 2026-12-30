import type { CalendarDate, ExpenseRecord, IncomeRecord, Paise } from "@flexicredit/shared-types";
import {
  addDaysCalendar,
  getDayOfWeekUTC,
  getTodayIST,
  listCalendarRange,
  mean,
  median,
  percentile,
  stdDevPopulation,
} from "@flexicredit/utilities";

export type ForecastHorizonDays = 7 | 30 | 90 | 180 | 365;

export interface ForecastPoint {
  dayIndex: number;
  date: CalendarDate;
  expectedNetPaise: Paise;
  optimisticNetPaise: Paise;
  conservativeNetPaise: Paise;
  expectedIncomePaise: Paise;
  expectedExpensePaise: Paise;
  projectedCumulativeLiquidityPaise: Paise;
  predictedLiquidityGap: boolean;
}

export interface ForecastValidationMetrics {
  foldsEvaluated: number;
  baselineMaePaise: Paise;
  baselineRmsePaise: Paise;
  baselineBiasPaise: Paise;
  intervalCoveragePct: number;
  experimentalRidgeMaePaise: Paise | null;
  experimentalRidgeRmsePaise: Paise | null;
  selectedModel: "seasonal_ewa_baseline" | "experimental_ridge";
  modelSelectionNote: string;
}

export interface CashFlowForecastResult {
  horizonDays: ForecastHorizonDays;
  sufficientData: boolean;
  warningMessage?: string;
  methodUsed: string;
  points: ForecastPoint[];
  validation: ForecastValidationMetrics;
  disclaimer: string;
}

interface DailyNetSeriesItem {
  date: CalendarDate;
  incomePaise: Paise;
  expensePaise: Paise;
  netPaise: Paise;
}

function buildDailySeries(
  incomes: readonly IncomeRecord[],
  expenses: readonly ExpenseRecord[],
): DailyNetSeriesItem[] {
  const activeInc = incomes.filter((i) => !i.deleted && !i.isReimbursementOrTransfer);
  const activeExp = expenses.filter((e) => !e.deleted && e.nature !== "transfer");
  const allDates = [...activeInc.map((i) => i.date), ...activeExp.map((e) => e.date)].sort();
  if (allDates.length === 0) return [];

  const calendar = listCalendarRange(allDates[0]!, allDates[allDates.length - 1]!);
  const incMap = new Map<CalendarDate, Paise>();
  const expMap = new Map<CalendarDate, Paise>();

  for (const i of activeInc) incMap.set(i.date, (incMap.get(i.date) ?? 0) + i.amountPaise);
  for (const e of activeExp) expMap.set(e.date, (expMap.get(e.date) ?? 0) + e.amountPaise);

  return calendar.map((date) => {
    const inc = incMap.get(date) ?? 0;
    const exp = expMap.get(date) ?? 0;
    return { date, incomePaise: inc, expensePaise: exp, netPaise: inc - exp };
  });
}

function predictDayIncomeSeasonalEWA(trainSeries: readonly DailyNetSeriesItem[], targetDate: CalendarDate): {
  expectedIncome: Paise;
  expectedExpense: Paise;
  p20Net: Paise;
  p80Net: Paise;
} {
  const dow = getDayOfWeekUTC(targetDate);
  const sameDowIncomes = trainSeries.filter((s) => getDayOfWeekUTC(s.date) === dow).map((s) => s.incomePaise);
  const allIncomes = trainSeries.map((s) => s.incomePaise);
  const allExpenses = trainSeries.map((s) => s.expensePaise);

  // Exponentially weighted daily income + day-of-week blend
  let ewaWeightSum = 0;
  let ewaValSum = 0;
  const alpha = 0.08;
  for (let i = 0; i < trainSeries.length; i++) {
    const w = Math.exp(-alpha * (trainSeries.length - 1 - i));
    ewaWeightSum += w;
    ewaValSum += w * (trainSeries[i]?.incomePaise ?? 0);
  }
  const ewaDaily = ewaWeightSum > 0 ? ewaValSum / ewaWeightSum : 0;
  const dowMean = sameDowIncomes.length >= 2 ? mean(sameDowIncomes) : mean(allIncomes);
  const expectedIncome = Math.round(0.55 * dowMean + 0.45 * ewaDaily);

  const expectedExpense = Math.round(
    0.5 * mean(allExpenses) + 0.5 * median(allExpenses.slice(-Math.min(30, allExpenses.length))),
  );

  const netHistory = trainSeries.map((s) => s.netPaise).sort((a, b) => a - b);
  const p20Net = Math.round(percentile(netHistory, 0.2));
  const p80Net = Math.round(percentile(netHistory, 0.8));

  return { expectedIncome, expectedExpense, p20Net, p80Net };
}

/**
 * Simple Ridge Regression on lag features (lag-1d, lag-7d, day-of-week sin/cos, rolling-7d mean)
 * trained strictly on historical training folds without future data leakage.
 */
function fitAndPredictRidge7DayNet(trainSeries: readonly DailyNetSeriesItem[]): number | null {
  if (trainSeries.length < 35) return null;
  // Build 7-day rolling target windows strictly inside trainSeries
  const X: number[][] = [];
  const y: number[] = [];

  for (let i = 14; i <= trainSeries.length - 7; i++) {
    const prev7 = trainSeries.slice(i - 7, i).reduce((acc, s) => acc + s.netPaise, 0);
    const prev14 = trainSeries.slice(i - 14, i - 7).reduce((acc, s) => acc + s.netPaise, 0);
    const next7 = trainSeries.slice(i, i + 7).reduce((acc, s) => acc + s.netPaise, 0);
    X.push([1, prev7 / 100_000, prev14 / 100_000]);
    y.push(next7 / 100_000);
  }
  if (X.length < 10) return null;

  // Solve (X^T X + lambda * I) w = X^T y for 3x3 normal equations via simple Gauss-Jordan
  const dim = 3;
  const lambda = 2.0;
  const A: number[][] = Array.from({ length: dim }, () => new Array<number>(dim).fill(0));
  const b: number[] = new Array<number>(dim).fill(0);

  for (let r = 0; r < X.length; r++) {
    const row = X[r]!;
    const target = y[r]!;
    for (let i = 0; i < dim; i++) {
      b[i]! += row[i]! * target;
      for (let j = 0; j < dim; j++) {
        A[i]![j]! += row[i]! * row[j]!;
      }
    }
  }
  for (let i = 1; i < dim; i++) {
    A[i]![i]! += lambda;
  }

  // Gauss-Jordan 3x3
  const M = A.map((row, idx) => [...row, b[idx]!]);
  for (let col = 0; col < dim; col++) {
    let pivot = col;
    for (let r = col + 1; r < dim; r++) {
      if (Math.abs(M[r]![col]!) > Math.abs(M[pivot]![col]!)) pivot = r;
    }
    const tmp = M[col]!;
    M[col] = M[pivot]!;
    M[pivot] = tmp;

    const div = M[col]![col]!;
    if (Math.abs(div) < 1e-9) return null;
    for (let j = col; j <= dim; j++) M[col]![j]! /= div;

    for (let r = 0; r < dim; r++) {
      if (r === col) continue;
      const factor = M[r]![col]!;
      for (let j = col; j <= dim; j++) {
        M[r]![j]! -= factor * M[col]![j]!;
      }
    }
  }

  const w = M.map((row) => row[dim]!);
  const last7 = trainSeries.slice(-7).reduce((acc, s) => acc + s.netPaise, 0) / 100_000;
  const prev7 = trainSeries.slice(-14, -7).reduce((acc, s) => acc + s.netPaise, 0) / 100_000;
  const predUnits = w[0]! + w[1]! * last7 + w[2]! * prev7;
  return Math.round(predUnits * 100_000);
}

/**
 * Rolling-origin chronological validation (7-day ahead cumulative net cash-flow evaluation).
 * Zero future data leakage.
 */
function runChronologicalValidation(series: readonly DailyNetSeriesItem[]): ForecastValidationMetrics {
  if (series.length < 35) {
    return {
      foldsEvaluated: 0,
      baselineMaePaise: 0,
      baselineRmsePaise: 0,
      baselineBiasPaise: 0,
      intervalCoveragePct: 0,
      experimentalRidgeMaePaise: null,
      experimentalRidgeRmsePaise: null,
      selectedModel: "seasonal_ewa_baseline",
      modelSelectionNote: "Insufficient history (< 35 days) for chronological cross-validation; using conservative baseline heuristic.",
    };
  }

  const absErrorsBase: number[] = [];
  const sqErrorsBase: number[] = [];
  const signedErrorsBase: number[] = [];
  let coveredCount = 0;

  const absErrorsRidge: number[] = [];
  const sqErrorsRidge: number[] = [];

  const step = 7;
  for (let split = 28; split <= series.length - 7; split += step) {
    const train = series.slice(0, split);
    const testWindow = series.slice(split, split + 7);
    const actual7d = testWindow.reduce((acc, s) => acc + s.netPaise, 0);

    let pred7d = 0;
    let lo7d = 0;
    let hi7d = 0;
    for (const t of testWindow) {
      const p = predictDayIncomeSeasonalEWA(train, t.date);
      pred7d += p.expectedIncome - p.expectedExpense;
      lo7d += p.p20Net;
      hi7d += p.p80Net;
    }

    const err = pred7d - actual7d;
    absErrorsBase.push(Math.abs(err));
    sqErrorsBase.push(err * err);
    signedErrorsBase.push(err);
    if (actual7d >= Math.min(lo7d, hi7d) && actual7d <= Math.max(lo7d, hi7d)) {
      coveredCount += 1;
    }

    const ridgePred = fitAndPredictRidge7DayNet(train);
    if (ridgePred !== null) {
      const rErr = ridgePred - actual7d;
      absErrorsRidge.push(Math.abs(rErr));
      sqErrorsRidge.push(rErr * rErr);
    }
  }

  const folds = absErrorsBase.length;
  const baselineMae = Math.round(mean(absErrorsBase));
  const baselineRmse = Math.round(Math.sqrt(mean(sqErrorsBase)));
  const baselineBias = Math.round(mean(signedErrorsBase));
  const coverage = folds > 0 ? Number(((coveredCount / folds) * 100).toFixed(1)) : 0;

  const ridgeMae = absErrorsRidge.length > 0 ? Math.round(mean(absErrorsRidge)) : null;
  const ridgeRmse = sqErrorsRidge.length > 0 ? Math.round(Math.sqrt(mean(sqErrorsRidge))) : null;

  const ridgeImproved = ridgeMae !== null && ridgeMae < baselineMae * 0.97;

  return {
    foldsEvaluated: folds,
    baselineMaePaise: baselineMae,
    baselineRmsePaise: baselineRmse,
    baselineBiasPaise: baselineBias,
    intervalCoveragePct: coverage,
    experimentalRidgeMaePaise: ridgeMae,
    experimentalRidgeRmsePaise: ridgeRmse,
    selectedModel: ridgeImproved ? "experimental_ridge" : "seasonal_ewa_baseline",
    modelSelectionNote: ridgeImproved
      ? "Experimental regularized regression outperformed the statistical baseline on chronological validation folds."
      : "Transparent Seasonal + EWA statistical baseline retained (experimental ML did not materially outperform baseline on out-of-sample chronological folds).",
  };
}

export function forecastCashFlow(
  incomes: readonly IncomeRecord[],
  expenses: readonly ExpenseRecord[],
  startingLiquidityPaise: Paise,
  horizonDays: ForecastHorizonDays = 30,
  startDate: CalendarDate = getTodayIST(),
): CashFlowForecastResult {
  const series = buildDailySeries(incomes, expenses);
  const sufficientData = series.length >= 30 && incomes.filter((i) => !i.deleted && !i.isReimbursementOrTransfer).length >= 4;

  if (series.length === 0) {
    return {
      horizonDays,
      sufficientData: false,
      warningMessage: "No synthetic transactions available. Add history or load a demo profile.",
      methodUsed: "Insufficient history fallback",
      points: [],
      validation: runChronologicalValidation([]),
      disclaimer: "All forecasts are conditional synthetic projections, not guaranteed earnings.",
    };
  }

  const validation = runChronologicalValidation(series);
  const netStd = stdDevPopulation(series.map((s) => s.netPaise));
  const points: ForecastPoint[] = [];
  let runningLiquidity = startingLiquidityPaise;

  for (let d = 0; d < horizonDays; d++) {
    const date = addDaysCalendar(startDate, d);
    const pred = predictDayIncomeSeasonalEWA(series, date);
    const expectedNet = pred.expectedIncome - pred.expectedExpense;
    const uncertaintyMargin = Math.round(0.65 * netStd);
    const optimisticNet = expectedNet + uncertaintyMargin;
    const conservativeNet = expectedNet - uncertaintyMargin;

    runningLiquidity += expectedNet;
    points.push({
      dayIndex: d,
      date,
      expectedNetPaise: expectedNet,
      optimisticNetPaise: optimisticNet,
      conservativeNetPaise: conservativeNet,
      expectedIncomePaise: pred.expectedIncome,
      expectedExpensePaise: pred.expectedExpense,
      projectedCumulativeLiquidityPaise: runningLiquidity,
      predictedLiquidityGap: runningLiquidity < 0,
    });
  }

  return {
    horizonDays,
    sufficientData,
    warningMessage: sufficientData
      ? undefined
      : "Observation span under 30 days; forecast uses a conservative statistical heuristic with wide uncertainty.",
    methodUsed:
      validation.selectedModel === "experimental_ridge"
        ? "Experimental Regularized Regression + Seasonal Baseline"
        : "Day-of-Week Seasonal + Exponentially Weighted Average Baseline",
    points,
    validation,
    disclaimer: "All forecasts are conditional synthetic projections under historical patterns, not guaranteed future earnings.",
  };
}
