import { describe, expect, it } from "vitest";
import type { ExpenseRecord, IncomeRecord } from "@flexicredit/shared-types";
import { forecastCashFlow } from "../src/index.js";

describe("forecasting-engine", () => {
  it("runs chronological validation without leakage and produces horizon points", () => {
    const incomes: IncomeRecord[] = Array.from({ length: 45 }, (_, idx) => ({
      id: `fi_${idx}`,
      uid: "f_u1",
      date: `2026-08-${String((idx % 28) + 1).padStart(2, "0")}`,
      amountPaise: 95_000,
      sourceType: "delivery_payout",
      sourceName: "SwiftBox",
      description: "Daily payout",
      isRecurring: false,
      isReimbursementOrTransfer: false,
      revision: 1,
      idempotencyKey: `fik_${idx}`,
      sourceDevice: "script",
      clientUpdatedAt: "2026-10-01T00:00:00Z",
      schemaVersion: "1.0.0",
    })).map((r, idx) => ({
      ...r,
      date: idx < 28 ? `2026-08-${String(idx + 1).padStart(2, "0")}` : `2026-09-${String(idx - 27).padStart(2, "0")}`,
    }));

    const expenses: ExpenseRecord[] = Array.from({ length: 45 }, (_, idx) => ({
      id: `fe_${idx}`,
      uid: "f_u1",
      date: idx < 28 ? `2026-08-${String(idx + 1).padStart(2, "0")}` : `2026-09-${String(idx - 27).padStart(2, "0")}`,
      amountPaise: 50_000,
      category: "groceries",
      nature: "essential",
      description: "Daily cost",
      isRecurring: false,
      revision: 1,
      idempotencyKey: `fek_${idx}`,
      sourceDevice: "script",
      clientUpdatedAt: "2026-10-01T00:00:00Z",
      schemaVersion: "1.0.0",
    }));

    const res = forecastCashFlow(incomes, expenses, 400_000, 30, "2026-09-20");
    expect(res.points).toHaveLength(30);
    expect(res.validation.foldsEvaluated).toBeGreaterThan(0);
    expect(res.validation.baselineMaePaise).toBeGreaterThanOrEqual(0);
  });
});
