import { describe, expect, it } from "vitest";
import { CURATED_DEMO_SPECS, generateBundleFromSpec } from "../../packages/dataset-factory/src/index.js";
import { computeAffordabilityAssessment } from "../../packages/financial-engine/src/index.js";
import { compareBaselineVsFlexiCredit, runThreeScenarioSuite } from "../../packages/simulation-engine/src/index.js";
import { optimizeRepaymentSchedules } from "../../packages/optimization-engine/src/index.js";
import { buildDeterministicMultilingualExplanation } from "../../packages/ai-contracts/src/index.js";

describe("end-to-end-synthetic-pipeline", () => {
  it("runs complete assessment, 3-scenario stress, baseline comparison, optimization, and EN/HI/MR AI explanation for all 8 curated profiles", () => {
    expect(CURATED_DEMO_SPECS.length).toBeGreaterThanOrEqual(8);

    for (const spec of CURATED_DEMO_SPECS) {
      const bundle = generateBundleFromSpec(spec);
      const assessment = computeAffordabilityAssessment(bundle);
      expect(assessment.waterfall.length).toBeGreaterThanOrEqual(5);

      const scenarios = runThreeScenarioSuite(
        bundle.profile,
        bundle.incomes,
        bundle.expenses,
        bundle.obligations,
        {
          proposedLoanPrincipalPaise: Math.max(1_000_000, assessment.hypotheticalAffordablePrincipalPaise),
          annualInterestBps: 1400,
          durationMonths: 12,
          installmentFrequency: "monthly",
          repaymentDayOffset: 5,
          minimumLiquidityBufferPaise: assessment.requiredEmergencyBufferPaise,
        },
      );
      expect(scenarios.optimistic.timeline.length).toBe(90);
      expect(scenarios.adverse.timeline.length).toBe(90);

      const cmp = compareBaselineVsFlexiCredit({
        profile: bundle.profile,
        incomes: bundle.incomes,
        expenses: bundle.expenses,
        obligations: bundle.obligations,
        assessment,
        mode: "same_requested_loan",
        requestedPrincipalPaise: 3_000_000,
      });
      expect(cmp.methodologyNote).toContain("identical synthetic borrower transactions");

      const opt = optimizeRepaymentSchedules(
        bundle.profile,
        bundle.incomes,
        bundle.expenses,
        bundle.obligations,
        assessment,
        {
          requestedPrincipalPaise: Math.max(1_000_000, assessment.hypotheticalAffordablePrincipalPaise),
          annualInterestBps: 1400,
        },
      );
      expect(opt.evaluatedCount).toBeGreaterThan(0);

      for (const lang of ["en", "hi", "mr"] as const) {
        const ai = buildDeterministicMultilingualExplanation({
          question: "Why is my stress at this level?",
          language: lang,
          detailLevel: "simple",
          profileName: bundle.profile.displayName,
          assessment,
        });
        expect(ai.summary.length).toBeGreaterThan(20);
        expect(ai.disclaimer.length).toBeGreaterThan(20);
      }
    }
  });
});
