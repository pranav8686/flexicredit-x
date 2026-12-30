import { describe, expect, it } from "vitest";
import type { ExpenseRecord, IncomeRecord, ObligationRecord, UserProfile } from "@flexicredit/shared-types";
import {
  analyzeIncomeVolatility,
  computeAffordabilityAssessment,
  computeFlexiSplit,
  detectStressRadarAlerts,
} from "../src/index.js";

function makeProfile(overrides?: Partial<UserProfile>): UserProfile {
  return {
    uid: "test-user",
    displayName: "Aarav Test",
    workerCategory: "delivery_partner",
    incomeFrequency: "weekly",
    preferredLanguage: "en",
    interfaceMode: "professional",
    timezone: "Asia/Kolkata",
    isSyntheticDemo: true,
    currentLiquidBalancePaise: 600_000, // ₹6,000
    emergencyFundBalancePaise: 1_200_000, // ₹12,000
    onboardingCompleted: true,
    dataRevision: 1,
    revision: 1,
    idempotencyKey: "init",
    sourceDevice: "script",
    clientUpdatedAt: "2026-10-01T00:00:00Z",
    schemaVersion: "1.0.0",
    createdAt: "2026-07-01T00:00:00Z",
    ...overrides,
  };
}

function makeIncome(date: string, amountRupees: number, sourceName = "SwiftBox", extra?: Partial<IncomeRecord>): IncomeRecord {
  return {
    id: `inc_${date}_${sourceName}`,
    uid: "test-user",
    date,
    amountPaise: Math.round(amountRupees * 100),
    sourceType: "delivery_payout",
    sourceName,
    description: "Synthetic payout",
    isRecurring: false,
    isReimbursementOrTransfer: false,
    revision: 1,
    idempotencyKey: `key_${date}`,
    sourceDevice: "script",
    clientUpdatedAt: "2026-10-01T00:00:00Z",
    schemaVersion: "1.0.0",
    ...extra,
  };
}

function makeExpense(
  date: string,
  amountRupees: number,
  nature: ExpenseRecord["nature"] = "essential",
  category: ExpenseRecord["category"] = "groceries",
): ExpenseRecord {
  return {
    id: `exp_${date}_${category}`,
    uid: "test-user",
    date,
    amountPaise: Math.round(amountRupees * 100),
    category,
    nature,
    description: "Synthetic expense",
    isRecurring: false,
    revision: 1,
    idempotencyKey: `key_exp_${date}`,
    sourceDevice: "script",
    clientUpdatedAt: "2026-10-01T00:00:00Z",
    schemaVersion: "1.0.0",
  };
}

describe("financial-engine", () => {
  it("flags insufficient history when observation span < 30 days", () => {
    const incomes = [makeIncome("2026-10-01", 3000), makeIncome("2026-10-08", 3200)];
    const expenses = [makeExpense("2026-10-02", 1500)];
    const assessment = computeAffordabilityAssessment({
      profile: makeProfile(),
      incomes,
      expenses,
      obligations: [],
    });
    expect(assessment.volatility.classification).toBe("insufficient_information");
    expect(assessment.timelineVerifiedInstallmentPaise).toBe(0);
    expect(assessment.reasonCodes).toContain("INSUFFICIENT_HISTORY");
  });

  it("distinguishes stable income from highly volatile income and excludes transfers", () => {
    const stableIncomes: IncomeRecord[] = [
      makeIncome("2026-07-05", 10000),
      makeIncome("2026-07-19", 10200),
      makeIncome("2026-08-05", 9900),
      makeIncome("2026-08-19", 10100),
      makeIncome("2026-09-05", 10000),
      makeIncome("2026-09-19", 10050),
      makeIncome("2026-09-20", 50000, "SelfTransfer", { isReimbursementOrTransfer: true }),
    ];
    const volatileIncomes: IncomeRecord[] = [
      makeIncome("2026-07-05", 24000),
      makeIncome("2026-07-19", 3000),
      makeIncome("2026-08-05", 5000),
      makeIncome("2026-08-19", 2000),
      makeIncome("2026-09-05", 29000),
      makeIncome("2026-09-19", 4000),
    ];

    const stableVol = analyzeIncomeVolatility(stableIncomes, [], []);
    const volatileVol = analyzeIncomeVolatility(volatileIncomes, [], []);

    expect(stableVol.excludedTransfersPaise).toBe(5_000_000);
    expect(stableVol.classification).toBe("stable");
    expect(volatileVol.coefficientOfVariationPct).toBeGreaterThan(stableVol.coefficientOfVariationPct);
    expect(["moderately_volatile", "highly_volatile"]).toContain(volatileVol.classification);
  });

  it("handles negative cash flow and existing obligations without fabricating capacity", () => {
    const incomes = [
      makeIncome("2026-07-07", 7000),
      makeIncome("2026-07-21", 7000),
      makeIncome("2026-08-07", 6500),
      makeIncome("2026-08-21", 6500),
      makeIncome("2026-09-07", 7000),
      makeIncome("2026-09-21", 6500),
    ];
    const expenses = [
      makeExpense("2026-07-10", 11000, "essential", "housing"),
      makeExpense("2026-08-10", 11000, "essential", "housing"),
      makeExpense("2026-09-10", 11000, "essential", "housing"),
    ];
    const obligations: ObligationRecord[] = [
      {
        id: "ob_1",
        uid: "test-user",
        lenderLabel: "Bike EMI",
        monthlyOrPeriodicAmountPaise: 450_000,
        frequency: "monthly",
        dueDayOfMonthOrWeek: 5,
        remainingPrincipalPaise: 3_600_000,
        remainingInstallments: 8,
        active: true,
        revision: 1,
        idempotencyKey: "ob_1",
        sourceDevice: "script",
        clientUpdatedAt: "2026-10-01T00:00:00Z",
        schemaVersion: "1.0.0",
      },
    ];

    const assessment = computeAffordabilityAssessment({
      profile: makeProfile({ currentLiquidBalancePaise: 100_000, emergencyFundBalancePaise: 0 }),
      incomes,
      expenses,
      obligations,
    });

    expect(assessment.availableConservativeSurplusPaise).toBeLessThanOrEqual(0);
    expect(assessment.timelineVerifiedInstallmentPaise).toBe(0);
    expect(assessment.hypotheticalAffordablePrincipalPaise).toBe(0);
    expect(assessment.stressClassification).toBe("high_projected_stress");
  });

  it("is strictly invariant across worker categories for identical financial inputs", () => {
    const incomes = [
      makeIncome("2026-07-05", 12000),
      makeIncome("2026-07-20", 11000),
      makeIncome("2026-08-05", 11500),
      makeIncome("2026-08-20", 10500),
      makeIncome("2026-09-05", 12200),
      makeIncome("2026-09-20", 11800),
    ];
    const expenses = [
      makeExpense("2026-07-06", 8000, "essential", "housing"),
      makeExpense("2026-08-06", 8000, "essential", "housing"),
      makeExpense("2026-09-06", 8000, "essential", "housing"),
    ];

    const a = computeAffordabilityAssessment({
      profile: makeProfile({ workerCategory: "delivery_partner" }),
      incomes,
      expenses,
      obligations: [],
    });
    const b = computeAffordabilityAssessment({
      profile: makeProfile({ workerCategory: "construction_worker" }),
      incomes,
      expenses,
      obligations: [],
    });

    expect(a.timelineVerifiedInstallmentPaise).toBe(b.timelineVerifiedInstallmentPaise);
    expect(a.hypotheticalAffordablePrincipalPaise).toBe(b.hypotheticalAffordablePrincipalPaise);
    expect(a.stressClassification).toBe(b.stressClassification);
  });

  it("validates FlexiSplit allocations never exceed 100% and produces StressRadar alerts", () => {
    const badSplit = computeFlexiSplit(250_000, {
      essentials: 60,
      obligations: 25,
      emergency_savings: 15,
      repayment_reserve: 10,
      goals: 0,
      discretionary: 0,
    });
    expect(badSplit.valid).toBe(false);

    const goodSplit = computeFlexiSplit(250_000, {
      essentials: 50,
      obligations: 20,
      emergency_savings: 10,
      repayment_reserve: 10,
      goals: 5,
      discretionary: 5,
    });
    expect(goodSplit.valid).toBe(true);
    expect(goodSplit.totalAllocatedPaise).toBe(250_000);

    const assessment = computeAffordabilityAssessment({
      profile: makeProfile({ currentLiquidBalancePaise: 50_000, emergencyFundBalancePaise: 0 }),
      incomes: [
        makeIncome("2026-07-05", 12000),
        makeIncome("2026-07-20", 11000),
        makeIncome("2026-08-05", 11500),
        makeIncome("2026-08-20", 10500),
        makeIncome("2026-09-05", 12200),
        makeIncome("2026-09-20", 11800),
      ],
      expenses: [
        makeExpense("2026-07-06", 7000, "essential", "housing"),
        makeExpense("2026-08-06", 7000, "essential", "housing"),
        makeExpense("2026-09-06", 7000, "essential", "housing"),
      ],
      obligations: [],
    });
    const alerts = detectStressRadarAlerts(assessment);
    expect(alerts.length).toBeGreaterThan(0);
  });

  it("avoids absurd emergencyCoverageDays when zero essential or business costs are logged", () => {
    const incomes = [
      makeIncome("2026-07-05", 10000),
      makeIncome("2026-08-05", 10000),
      makeIncome("2026-09-05", 10000),
      makeIncome("2026-09-19", 10000),
    ];
    const assessment = computeAffordabilityAssessment({
      profile: makeProfile({ currentLiquidBalancePaise: 620_000, emergencyFundBalancePaise: 900_000 }),
      incomes,
      expenses: [],
      obligations: [],
    });

    expect(assessment.emergencyCoverageDays).toBe(0);
    expect(assessment.requiredEmergencyBufferPaise).toBe(0);
  });
});
