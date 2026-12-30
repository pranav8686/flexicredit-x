import { describe, expect, it } from "vitest";
import type { ExpenseRecord, IncomeRecord, UserProfile } from "@flexicredit/shared-types";
import { computeAffordabilityAssessment } from "@flexicredit/financial-engine";
import { buildGoalToCreditPlan, optimizeRepaymentSchedules } from "../src/index.js";

const profile: UserProfile = {
  uid: "opt_u1",
  displayName: "Meera Opt",
  workerCategory: "freelancer",
  incomeFrequency: "weekly",
  preferredLanguage: "en",
  interfaceMode: "professional",
  timezone: "Asia/Kolkata",
  isSyntheticDemo: true,
  currentLiquidBalancePaise: 700_000,
  emergencyFundBalancePaise: 1_000_000,
  onboardingCompleted: true,
  dataRevision: 1,
  revision: 1,
  idempotencyKey: "k1",
  sourceDevice: "script",
  clientUpdatedAt: "2026-10-01T00:00:00Z",
  schemaVersion: "1.0.0",
  createdAt: "2026-07-01T00:00:00Z",
};

const incomes: IncomeRecord[] = Array.from({ length: 12 }, (_, idx) => {
  const month = 7 + Math.floor(idx / 4);
  const day = 4 + (idx % 4) * 7;
  return {
    id: `inc_${idx}`,
    uid: "opt_u1",
    date: `2026-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
    amountPaise: 550_000,
    sourceType: "freelance_payment",
    sourceName: "DesignStudio",
    description: "Milestone payout",
    isRecurring: false,
    isReimbursementOrTransfer: false,
    revision: 1,
    idempotencyKey: `ik_${idx}`,
    sourceDevice: "script",
    clientUpdatedAt: "2026-10-01T00:00:00Z",
    schemaVersion: "1.0.0",
  };
});

const expenses: ExpenseRecord[] = ["2026-07-06", "2026-08-06", "2026-09-06"].map((date, idx) => ({
  id: `exp_${idx}`,
  uid: "opt_u1",
  date,
  amountPaise: 900_000,
  category: "housing",
  nature: "essential",
  description: "Rent & essentials",
  isRecurring: true,
  revision: 1,
  idempotencyKey: `ek_${idx}`,
  sourceDevice: "script",
  clientUpdatedAt: "2026-10-01T00:00:00Z",
  schemaVersion: "1.0.0",
}));

describe("optimization-engine", () => {
  it("finds feasible Pareto-optimal schedules for affordable principal and explains infeasibility for excessive principal", () => {
    const assessment = computeAffordabilityAssessment({ profile, incomes, expenses, obligations: [] });

    const feasibleRes = optimizeRepaymentSchedules(profile, incomes, expenses, [], assessment, {
      requestedPrincipalPaise: 2_500_000,
      annualInterestBps: 1400,
    });
    expect(feasibleRes.feasibleCount).toBeGreaterThan(0);
    expect(feasibleRes.paretoFrontier.length).toBeGreaterThan(0);

    const infeasibleRes = optimizeRepaymentSchedules(profile, incomes, expenses, [], assessment, {
      requestedPrincipalPaise: 50_000_000, // ₹5,00,000 impossible
      annualInterestBps: 1400,
    });
    expect(infeasibleRes.feasibleCount).toBe(0);
    expect(infeasibleRes.infeasibilityExplanation).toBeTruthy();
  });

  it("builds a Goal-to-Credit readiness roadmap", () => {
    const assessment = computeAffordabilityAssessment({ profile, incomes, expenses, obligations: [] });
    const plan = buildGoalToCreditPlan(assessment, "Purchase EV Scooter", 8_500_000, 1_500_000);
    expect(plan.roadmapSteps.length).toBeGreaterThan(0);
    expect(plan.disclaimer).toContain("conditional synthetic simulation");
  });
});
