import { writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { generateSyntheticCohort } from "../packages/dataset-factory/src/index.js";
import { computeAffordabilityAssessment } from "../packages/financial-engine/src/index.js";
import { compareBaselineVsFlexiCredit, runMonteCarloSimulation } from "../packages/simulation-engine/src/index.js";
import { runFairnessAudit } from "../packages/fairness-engine/src/index.js";
import { mean, median } from "../packages/utilities/src/index.js";

const tStart = Date.now();
const cohortSize = 200;
const seed = 202612;
const bundles = generateSyntheticCohort(cohortSize, seed, 12);

const baselineShortfalls: number[] = [];
const flexiShortfalls: number[] = [];
const baselineBreaches: number[] = [];
const flexiBreaches: number[] = [];
const flexiInstallments: number[] = [];
const baselineInstallments: number[] = [];
const calcDurationsMs: number[] = [];
let feasibleFlexiCount = 0;

for (const bundle of bundles) {
  const c0 = performance.now();
  const assessment = computeAffordabilityAssessment(bundle);
  calcDurationsMs.push(performance.now() - c0);

  if (assessment.timelineVerifiedInstallmentPaise > 0) feasibleFlexiCount += 1;

  const cmp = compareBaselineVsFlexiCredit({
    profile: bundle.profile,
    incomes: bundle.incomes,
    expenses: bundle.expenses,
    obligations: bundle.obligations,
    assessment,
    mode: "recommended_amount",
    requestedPrincipalPaise: Math.max(1_500_000, assessment.hypotheticalAffordablePrincipalPaise),
  });

  baselineShortfalls.push(cmp.baseline.simulation.shortfallDays);
  flexiShortfalls.push(cmp.flexicredit.simulation.shortfallDays);
  baselineBreaches.push(cmp.baseline.simulation.bufferBreachDays);
  flexiBreaches.push(cmp.flexicredit.simulation.bufferBreachDays);
  baselineInstallments.push(cmp.baseline.proposedInstallmentPaise);
  flexiInstallments.push(cmp.flexicredit.feasibleInstallmentPaise);
}

const fairness = runFairnessAudit(bundles);
const sampleMc = runMonteCarloSimulation(
  bundles[0]!.profile,
  bundles[0]!.incomes,
  bundles[0]!.expenses,
  bundles[0]!.obligations,
  {
    seed: 42,
    iterations: 1000,
    horizonDays: 90,
    blockSizeDays: 7,
    payoutDelayProbability: 0.15,
    maxPayoutDelayDays: 3,
    expenseShockProbabilityPerMonth: 0.25,
    expenseShockMeanPaise: 200_000,
    proposedInstallmentPaise: bundles[0] ? 150_000 : 0,
    installmentFrequency: "fortnightly",
    repaymentDayOffset: 5,
    minimumLiquidityBufferPaise: 400_000,
  },
);

const report = {
  label: "Synthetic benchmark results under documented simulation assumptions.",
  generatedAt: new Date().toISOString(),
  seed,
  evaluatedProfiles: cohortSize,
  feasiblePlanCoveragePct: Number(((feasibleFlexiCount / cohortSize) * 100).toFixed(2)),
  baselineMeanShortfallDays: Number(mean(baselineShortfalls).toFixed(2)),
  flexiMeanShortfallDays: Number(mean(flexiShortfalls).toFixed(2)),
  baselineMedianShortfallDays: Number(median(baselineShortfalls).toFixed(2)),
  flexiMedianShortfallDays: Number(median(flexiShortfalls).toFixed(2)),
  baselineMeanBufferBreachDays: Number(mean(baselineBreaches).toFixed(2)),
  flexiMeanBufferBreachDays: Number(mean(flexiBreaches).toFixed(2)),
  baselineMeanInstallmentPaise: Math.round(mean(baselineInstallments)),
  flexiMeanInstallmentPaise: Math.round(mean(flexiInstallments)),
  meanAssessmentComputeMs: Number(mean(calcDurationsMs).toFixed(3)),
  monteCarlo1000PathsMs: sampleMc.durationMs,
  fairnessInvariancePassRatePct: fairness.invariance.passRatePct,
  totalRuntimeMs: Date.now() - tStart,
};

const outDir = resolve(process.cwd(), "datasets/fixtures");
mkdirSync(outDir, { recursive: true });
writeFileSync(resolve(outDir, "benchmark-results.json"), JSON.stringify(report, null, 2), "utf8");
console.log(JSON.stringify(report, null, 2));
