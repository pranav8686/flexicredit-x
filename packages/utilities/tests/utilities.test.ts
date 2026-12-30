import { describe, expect, it } from "vitest";
import {
  addDaysCalendar,
  buildAmortizationSchedule,
  calculateAffordablePrincipalPaise,
  calculatePeriodicInstallmentPaise,
  createSeededRng,
  formatINR,
  rupeesToPaise,
} from "../src/index.js";

describe("utilities", () => {
  it("generates identical sequences from Mulberry32 PRNG for same seed", () => {
    const r1 = createSeededRng(98765);
    const r2 = createSeededRng(98765);
    expect([r1(), r1(), r1()]).toEqual([r2(), r2(), r2()]);
  });

  it("handles zero-interest and standard amortization accurately in integer paise", () => {
    const zeroInt = buildAmortizationSchedule(1_200_000, 0, 12, "monthly");
    expect(zeroInt.totalInterestPaise).toBe(0);
    expect(zeroInt.totalRepaymentPaise).toBe(1_200_000);
    expect(zeroInt.rows[zeroInt.rows.length - 1]?.remainingPrincipalPaise).toBe(0);

    const std = buildAmortizationSchedule(2_400_000, 1400, 12, "monthly");
    expect(std.totalInterestPaise).toBeGreaterThan(0);
    expect(std.rows[std.rows.length - 1]?.remainingPrincipalPaise).toBe(0);

    const pmt = calculatePeriodicInstallmentPaise(2_400_000, 1400, 12, "monthly");
    const pv = calculateAffordablePrincipalPaise(pmt, 1400, 12, "monthly");
    expect(pv).toBeGreaterThanOrEqual(2_390_000);
  });

  it("formats INR and manipulates explicit YYYY-MM-DD calendar dates cleanly", () => {
    expect(rupeesToPaise(2500)).toBe(250_000);
    expect(formatINR(250_000)).toContain("2,500");
    expect(addDaysCalendar("2026-02-28", 1)).toBe("2026-03-01");
  });
});
