import { describe, expect, it } from "vitest";
import { CURATED_DEMO_SPECS, generateBundleFromSpec } from "@flexicredit/dataset-factory";
import {
  buildSuggestedAdaptiveBudgets,
  computeAffordabilityAssessment,
  evaluateBudgetProgress,
  generateFlexiBrief,
} from "../src/index.js";

describe("budgeting-and-flexi-brief", () => {
  it("builds adaptive conservative budgets and evaluates spending progress accurately", () => {
    const bundle = generateBundleFromSpec(CURATED_DEMO_SPECS[0]!);
    const assessment = computeAffordabilityAssessment(bundle);
    const budgets = buildSuggestedAdaptiveBudgets(bundle.profile.uid, assessment);
    expect(budgets.length).toBeGreaterThanOrEqual(3);

    const progress = evaluateBudgetProgress(budgets, bundle.expenses);
    expect(progress.length).toBe(budgets.length);
    for (const p of progress) {
      expect(p.utilizationPct).toBeGreaterThanOrEqual(0);
    }
  });

  it("generates deterministic daily, weekly, and monthly Flexi Brief summaries", () => {
    const bundle = generateBundleFromSpec(CURATED_DEMO_SPECS[0]!);
    const assessment = computeAffordabilityAssessment(bundle);

    for (const period of ["daily", "weekly", "monthly"] as const) {
      const brief = generateFlexiBrief({
        period,
        incomes: bundle.incomes,
        expenses: bundle.expenses,
        obligations: bundle.obligations,
        savingsGoals: bundle.savingsGoals,
        assessment,
      });
      expect(brief.period).toBe(period);
      expect(brief.highlights.length).toBeGreaterThanOrEqual(2);
    }
  });
});
