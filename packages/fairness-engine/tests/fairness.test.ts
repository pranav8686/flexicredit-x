import { describe, expect, it } from "vitest";
import { runFairnessAudit } from "../src/index.js";
import type { SyntheticWorkerBundle } from "../src/index.js";

describe("fairness-engine", () => {
  it("passes 100% counterfactual worker-category invariance", () => {
    const bundle: SyntheticWorkerBundle = {
      profile: {
        uid: "fair_1",
        displayName: "Fairness Test",
        workerCategory: "street_vendor",
        incomeFrequency: "weekly",
        preferredLanguage: "en",
        interfaceMode: "professional",
        timezone: "Asia/Kolkata",
        isSyntheticDemo: true,
        currentLiquidBalancePaise: 600_000,
        emergencyFundBalancePaise: 900_000,
        onboardingCompleted: true,
        dataRevision: 1,
        revision: 1,
        idempotencyKey: "fk1",
        sourceDevice: "script",
        clientUpdatedAt: "2026-10-01T00:00:00Z",
        schemaVersion: "1.0.0",
        createdAt: "2026-07-01T00:00:00Z",
      },
      incomes: Array.from({ length: 12 }, (_, idx) => ({
        id: `fi_${idx}`,
        uid: "fair_1",
        date: `2026-0${7 + Math.floor(idx / 4)}-${String(4 + (idx % 4) * 7).padStart(2, "0")}`,
        amountPaise: 450_000,
        sourceType: "cash_earning",
        sourceName: "Daily Stall",
        description: "Sales",
        isRecurring: false,
        isReimbursementOrTransfer: false,
        revision: 1,
        idempotencyKey: `fik_${idx}`,
        sourceDevice: "script",
        clientUpdatedAt: "2026-10-01T00:00:00Z",
        schemaVersion: "1.0.0",
      })),
      expenses: ["2026-07-05", "2026-08-05", "2026-09-05"].map((date, idx) => ({
        id: `fe_${idx}`,
        uid: "fair_1",
        date,
        amountPaise: 700_000,
        category: "groceries",
        nature: "essential",
        description: "Essentials",
        isRecurring: true,
        revision: 1,
        idempotencyKey: `fek_${idx}`,
        sourceDevice: "script",
        clientUpdatedAt: "2026-10-01T00:00:00Z",
        schemaVersion: "1.0.0",
      })),
      obligations: [],
    };

    const report = runFairnessAudit([bundle]);
    expect(report.invariance.passed).toBe(true);
    expect(report.invariance.passRatePct).toBe(100);
    expect(report.invariance.maxPrincipalDiscrepancyPaise).toBe(0);
  });
});
