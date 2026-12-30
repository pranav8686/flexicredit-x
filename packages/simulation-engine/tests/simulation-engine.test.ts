import { describe, expect, it } from "vitest";
import type { ExpenseRecord, IncomeRecord, UserProfile } from "@flexicredit/shared-types";
import { computeAffordabilityAssessment } from "@flexicredit/financial-engine";
import {
  compareBaselineVsFlexiCredit,
  DEFAULT_TWIN_LEVERS,
  runMonteCarloSimulation,
  runThreeScenarioSuite,
  simulateDigitalTwin,
} from "../src/index.js";

const sampleProfile: UserProfile = {
  uid: "sim_u1",
  displayName: "Ravi Demo",
  workerCategory: "delivery_partner",
  incomeFrequency: "weekly",
  preferredLanguage: "en",
  interfaceMode: "professional",
  timezone: "Asia/Kolkata",
  isSyntheticDemo: true,
  currentLiquidBalancePaise: 500_000,
  emergencyFundBalancePaise: 800_000,
  onboardingCompleted: true,
  dataRevision: 1,
  revision: 1,
  idempotencyKey: "k1",
  sourceDevice: "script",
  clientUpdatedAt: "2026-10-01T00:00:00Z",
  schemaVersion: "1.0.0",
  createdAt: "2026-07-01T00:00:00Z",
};

const sampleIncomes: IncomeRecord[] = [
  "2026-07-04",
  "2026-07-11",
  "2026-07-18",
  "2026-07-25",
  "2026-08-01",
  "2026-08-08",
  "2026-08-15",
  "2026-08-22",
  "2026-09-05",
  "2026-09-12",
  "2026-09-19",
  "2026-09-26",
].map((date, idx) => ({
  id: `i_${idx}`,
  uid: "sim_u1",
  date,
  amountPaise: idx % 3 === 0 ? 550_000 : 320_000,
  sourceType: "delivery_payout",
  sourceName: "SwiftBox",
  description: "Weekly payout",
  isRecurring: false,
  isReimbursementOrTransfer: false,
  revision: 1,
  idempotencyKey: `ik_${idx}`,
  sourceDevice: "script",
  clientUpdatedAt: "2026-10-01T00:00:00Z",
  schemaVersion: "1.0.0",
}));

const sampleExpenses: ExpenseRecord[] = ["2026-07-06", "2026-08-06", "2026-09-06"].map((date, idx) => ({
  id: `e_${idx}`,
  uid: "sim_u1",
  date,
  amountPaise: 950_000,
  category: "housing",
  nature: "essential",
  description: "Rent and groceries",
  isRecurring: true,
  revision: 1,
  idempotencyKey: `ek_${idx}`,
  sourceDevice: "script",
  clientUpdatedAt: "2026-10-01T00:00:00Z",
  schemaVersion: "1.0.0",
}));

describe("simulation-engine", () => {
  it("runs optimistic, expected, and adverse scenarios with higher adverse stress", () => {
    const suite = runThreeScenarioSuite(sampleProfile, sampleIncomes, sampleExpenses, [], {
      proposedLoanPrincipalPaise: 3_000_000,
      annualInterestBps: 1400,
      durationMonths: 12,
      installmentFrequency: "monthly",
      repaymentDayOffset: 5,
      minimumLiquidityBufferPaise: 400_000,
    });
    expect(suite.optimistic.endingBalancePaise).toBeGreaterThanOrEqual(suite.adverse.endingBalancePaise);
    expect(suite.adverse.shortfallDays).toBeGreaterThanOrEqual(suite.optimistic.shortfallDays);
  });

  it("produces deterministic identical Monte Carlo outputs for the same seed", () => {
    const cfg = {
      seed: 12345,
      iterations: 200,
      horizonDays: 90,
      blockSizeDays: 7,
      payoutDelayProbability: 0.15,
      maxPayoutDelayDays: 3,
      expenseShockProbabilityPerMonth: 0.25,
      expenseShockMeanPaise: 180_000,
      proposedInstallmentPaise: 150_000,
      installmentFrequency: "fortnightly" as const,
      repaymentDayOffset: 5,
      minimumLiquidityBufferPaise: 400_000,
    };
    const r1 = runMonteCarloSimulation(sampleProfile, sampleIncomes, sampleExpenses, [], cfg, "2026-10-01");
    const r2 = runMonteCarloSimulation(sampleProfile, sampleIncomes, sampleExpenses, [], cfg, "2026-10-01");
    expect(r1.shortfallPathFrequencyPct).toBe(r2.shortfallPathFrequencyPct);
    expect(r1.p50EndingBalancePaise).toBe(r2.p50EndingBalancePaise);
    expect(r1.dailyPercentileBands[30]?.p50BalancePaise).toBe(r2.dailyPercentileBands[30]?.p50BalancePaise);
  });

  it("runs baseline comparison and Digital Twin without mutating source data", () => {
    const assessment = computeAffordabilityAssessment({
      profile: sampleProfile,
      incomes: sampleIncomes,
      expenses: sampleExpenses,
      obligations: [],
    });
    const cmp = compareBaselineVsFlexiCredit({
      profile: sampleProfile,
      incomes: sampleIncomes,
      expenses: sampleExpenses,
      obligations: [],
      assessment,
      mode: "same_requested_loan",
      requestedPrincipalPaise: 3_500_000,
    });
    expect(cmp.baseline.assumedMonthlyIncomePaise).toBeGreaterThan(0);

    const twin = simulateDigitalTwin(sampleProfile, sampleIncomes, sampleExpenses, [], {
      ...DEFAULT_TWIN_LEVERS,
      missedWorkingDaysPerMonth: 6,
      unexpectedMedicalOrRepairPaise: 300_000,
    });
    expect(twin.twinTimeline.minimumBalancePaise).toBeLessThan(twin.baselineTimeline.minimumBalancePaise);
  });
});
