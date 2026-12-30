import { describe, expect, it } from "vitest";
import {
  CURATED_DEMO_SPECS,
  generateBundleFromSpec,
  generateSyntheticCohort,
} from "../src/index.js";

describe("dataset-factory", () => {
  it("contains at least 8 curated synthetic profiles with 12-month histories", () => {
    expect(CURATED_DEMO_SPECS.length).toBeGreaterThanOrEqual(8);
    for (const spec of CURATED_DEMO_SPECS) {
      const b = generateBundleFromSpec(spec);
      expect(b.incomes.length).toBeGreaterThan(10);
      expect(b.expenses.length).toBeGreaterThan(20);
      expect(b.profile.isSyntheticDemo).toBe(true);
    }
  });

  it("generates deterministic cohorts for reproducible benchmarks", () => {
    const c1 = generateSyntheticCohort(12, 4242, 6, "2026-10-01");
    const c2 = generateSyntheticCohort(12, 4242, 6, "2026-10-01");
    expect(c1.length).toBe(12);
    expect(c1[0]?.incomes[0]?.amountPaise).toBe(c2[0]?.incomes[0]?.amountPaise);
  });
});
