import type { PolicyConfig } from "@flexicredit/shared-types";

export const DEFAULT_POLICY_CONFIG: PolicyConfig = {
  policyVersion: "v1.0.0",
  engineVersion: "flexicredit-engine@1.0.0",
  minHistoryDays: 30,
  minIncomeEvents: 4,
  volatilityThresholdsPct: {
    stableMax: 20,
    mildlyIrregularMax: 40,
    moderatelyVolatileMax: 65,
  },
  safetyFactorsByVolatility: {
    stable: 0.75,
    mildly_irregular: 0.65,
    moderately_volatile: 0.55,
    highly_volatile: 0.45,
    insufficient_information: 0.35,
  },
  minimumCashBufferDays: 14,
  requiredEmergencySavingsRateBps: 500, // 5% of conservative usable income
  baselineInstallmentToIncomeRatioBps: 3500, // 35% illustrative fixed-income rule
  defaultAnnualInterestBps: 1400, // 14.00% p.a. illustrative
  defaultLoanMonths: 12,
};

export const SIMULATION_DISCLAIMER =
  "This assessment uses synthetic financial information and illustrative assumptions. It is not an actual loan approval, creditworthiness determination or lender offer.";
