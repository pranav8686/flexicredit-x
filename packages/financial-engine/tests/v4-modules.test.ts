import { describe, expect, it } from "vitest";
import { CURATED_DEMO_SPECS, generateBundleFromSpec } from "@flexicredit/dataset-factory";
import {
  calcBreakEvenUnits,
  calcBusinessProfit,
  calcCompoundInterest,
  calcEmergencyFundTarget,
  calcEmiSummary,
  calcHypotheticalAffordability,
  calcIncomeVariabilityFromSeries,
  calcInflationFutureCost,
  calcSavingsGoalTimeline,
  calcSimpleInterest,
  calculateTravelPlan,
  compareDebtRepaymentStrategies,
  computeAffordabilityAssessment,
  computeBusinessProfitLoss,
  detectRecurringSubscriptions,
  estimateIndiaTax,
  evaluateIncomeOpportunity,
  generateWrappedReview,
  planFinancialRecovery,
  planLifeEventScenario,
} from "../src/index.js";
import type { BusinessInvoiceRecord, ExpenseRecord, IncomeRecord } from "@flexicredit/shared-types";

describe("V4 Financial Engine Modules", () => {
  it("computes all 11 deterministic financial calculators accurately", () => {
    const emi = calcEmiSummary({ principalPaise: 10_000_000, annualInterestBps: 1200, durationMonths: 12 });
    expect(emi.installmentCount).toBe(12);
    expect(emi.installmentPaise).toBeGreaterThan(880_000);
    expect(emi.totalRepaymentPaise).toBeGreaterThan(10_000_000);

    const si = calcSimpleInterest({ principalPaise: 5_000_000, annualInterestBps: 1000, years: 2 });
    expect(si.interestPaise).toBe(1_000_000);
    expect(si.maturityAmountPaise).toBe(6_000_000);

    const ci = calcCompoundInterest({
      principalPaise: 10_000_000,
      annualInterestBps: 1000,
      years: 2,
      compoundsPerYear: 1,
    });
    expect(ci.maturityAmountPaise).toBe(12_100_000);

    const aff = calcHypotheticalAffordability({
      conservativeMonthlyIncomePaise: 2_500_000,
      essentialMonthlyExpensesPaise: 1_500_000,
      existingObligationsPaise: 200_000,
      safetyFactorPct: 75,
      annualInterestBps: 1600,
      durationMonths: 12,
    });
    expect(aff.maxSafeInstallmentPaise).toBe(600_000);
    expect(aff.affordablePrincipalPaise).toBeGreaterThan(6_000_000);

    const goal = calcSavingsGoalTimeline({
      targetPaise: 3_000_000,
      currentSavedPaise: 600_000,
      monthlyContributionPaise: 300_000,
      annualYieldBps: 0,
    });
    expect(goal.monthsToGoal).toBe(8);

    const ef = calcEmergencyFundTarget({
      monthlyEssentialExpensesPaise: 1_500_000,
      targetMonths: 3,
      currentReservePaise: 1_500_000,
    });
    expect(ef.recommendedTargetPaise).toBe(4_500_000);
    expect(ef.shortfallPaise).toBe(3_000_000);
    expect(ef.currentCoverageMonths).toBe(1);

    const inf = calcInflationFutureCost({ presentCostPaise: 10_000_000, annualInflationBps: 600, years: 2 });
    expect(inf.futureCostPaise).toBe(11_236_000);

    const bp = calcBusinessProfit({ revenuePaise: 5_000_000, fixedCostsPaise: 1_000_000, variableCostsPaise: 2_000_000 });
    expect(bp.netProfitPaise).toBe(2_000_000);
    expect(bp.marginPct).toBe(40);

    const varRes = calcIncomeVariabilityFromSeries([1_000_000, 2_000_000, 1_500_000]);
    expect(varRes.meanPaise).toBe(1_500_000);
    expect(varRes.coefficientOfVariationPct).toBeCloseTo(27.2, 1);

    const be = calcBreakEvenUnits({
      fixedCostPaise: 1_000_000,
      sellingPricePerUnitPaise: 50_000,
      variableCostPerUnitPaise: 30_000,
    });
    expect(be.breakEvenUnits).toBe(50);

    const debt = compareDebtRepaymentStrategies(
      [
        { id: "d1", label: "High Rate", balancePaise: 3_000_000, annualInterestBps: 2400, minMonthlyPaymentPaise: 250_000 },
        { id: "d2", label: "Small Bal", balancePaise: 1_500_000, annualInterestBps: 1000, minMonthlyPaymentPaise: 200_000 },
      ],
      200_000,
    );
    expect(debt.avalanche.totalInterestPaise).toBeLessThanOrEqual(debt.snowball.totalInterestPaise);
  });

  it("detects recurring subscriptions, separates business P&L without double-counting transfers, and estimates India tax", () => {
    const syncMeta = {
      revision: 1,
      idempotencyKey: "k",
      sourceDevice: "web" as const,
      clientUpdatedAt: "2026-12-01T00:00:00Z",
      schemaVersion: "4.0",
    };

    const expenses: ExpenseRecord[] = [
      { ...syncMeta, id: "e1", uid: "u", date: "2026-10-05", amountPaise: 49_900, category: "other", nature: "discretionary", description: "Cloud Storage Pro", isRecurring: true },
      { ...syncMeta, id: "e2", uid: "u", date: "2026-11-05", amountPaise: 54_900, category: "other", nature: "discretionary", description: "Cloud Storage Pro", isRecurring: true },
      { ...syncMeta, id: "e3", uid: "u", date: "2026-11-08", amountPaise: 200_000, category: "fuel", nature: "business_cost", description: "Scooter Petrol", isRecurring: false, workspaceScope: "business" },
      { ...syncMeta, id: "e4", uid: "u", date: "2026-11-09", amountPaise: 500_000, category: "other", nature: "transfer", description: "Self Transfer", isRecurring: false },
    ];

    const subs = detectRecurringSubscriptions(expenses);
    expect(subs.subscriptions.length).toBe(1);
    expect(subs.subscriptions[0].priceChangePct).toBeCloseTo(10, 1);
    expect(subs.subscriptions[0].annualizedCostPaise).toBeGreaterThan(600_000);

    const incomes: IncomeRecord[] = [
      { ...syncMeta, id: "i1", uid: "u", date: "2026-11-01", amountPaise: 2_500_000, sourceType: "delivery_payout", sourceName: "Platform", description: "Payout", isRecurring: false, isReimbursementOrTransfer: false, workspaceScope: "business" },
      { ...syncMeta, id: "i2", uid: "u", date: "2026-11-02", amountPaise: 500_000, sourceType: "other_synthetic", sourceName: "Own Transfer", description: "Internal", isRecurring: false, isReimbursementOrTransfer: true },
    ];
    const invoices: BusinessInvoiceRecord[] = [
      { ...syncMeta, id: "inv1", uid: "u", invoiceNumber: "INV-01", clientName: "Vendor Co", description: "Fleet delivery", amountPaise: 400_000, issuedDate: "2026-11-01", dueDate: "2026-11-15", status: "overdue", sourceType: "delivery_payout" },
    ];

    const pl = computeBusinessProfitLoss(incomes, expenses, invoices);
    expect(pl.grossBusinessRevenuePaise).toBe(2_500_000);
    expect(pl.operatingExpensesPaise).toBe(200_000);
    expect(pl.netOperatingProfitPaise).toBe(2_300_000);
    expect(pl.excludedInternalTransfersPaise).toBe(1_000_000);
    expect(pl.overdueReceivablesPaise).toBe(400_000);

    // FY 2025-26 New Regime: ₹12,00,000 taxable qualifies for full 87A rebate
    const taxZero = estimateIndiaTax({
      financialYear: "FY_2025_26",
      regime: "new",
      grossAnnualIncomePaise: 120_000_000,
      allowableBusinessExpensesPaise: 0,
      isSalariedForStandardDeduction: false,
      section80CPaise: 0,
      section80DPaise: 0,
    });
    expect(taxZero.totalEstimatedTaxPaise).toBe(0);

    // FY 2025-26 New Regime on ₹16,00,000 taxable (no std deduction)
    const taxPaid = estimateIndiaTax({
      financialYear: "FY_2025_26",
      regime: "new",
      grossAnnualIncomePaise: 160_000_000,
      allowableBusinessExpensesPaise: 0,
      isSalariedForStandardDeduction: false,
      section80CPaise: 0,
      section80DPaise: 0,
    });
    // 0-4L: 0, 4-8L: 20k, 8-12L: 40k, 12-16L: 60k => 1,20,000 + 4% cess = 1,24,800 INR (12,480,000 paise)
    expect(taxPaid.totalEstimatedTaxPaise).toBe(12_480_000);
  });

  it("runs Recovery, Opportunity, Life Event, Travel, and Wrapped planners on curated profiles", () => {
    const bundle = generateBundleFromSpec(CURATED_DEMO_SPECS[0]);
    const assessment = computeAffordabilityAssessment({
      profile: bundle.profile,
      incomes: bundle.incomes,
      expenses: bundle.expenses,
      obligations: bundle.obligations,
    });

    const recovery = planFinancialRecovery(assessment, {
      lostIncomeWeeks: 2,
      emergencyMedicalOrRepairPaise: 500_000,
      operatingCostIncreasePct: 10,
      payoutDelayDays: 6,
      essentialCutPct: 10,
    });
    expect(recovery.totalShockPaise).toBeGreaterThan(500_000);
    expect(recovery.recommendedActions.length).toBeGreaterThan(0);

    const opp = evaluateIncomeOpportunity(assessment, {
      label: "Evening shift expansion",
      extraMonthlyRevenuePaise: 600_000,
      extraOperatingCostPaise: 150_000,
      upfrontEquipmentPaise: 900_000,
      uncertaintyHaircutPct: 20,
    });
    expect(opp.netMonthlyGainConservativePaise).toBe(330_000);
    expect(opp.paybackMonths).toBe(3);

    const life = planLifeEventScenario(bundle.profile, assessment, {
      eventType: "vehicle_purchase",
      title: "Electric Scooter",
      upfrontCostPaise: 8_500_000,
      ongoingMonthlyChangePaise: 100_000,
      incomeDeltaPct: 15,
      horizonMonths: 24,
      useHypotheticalCreditPct: 70,
      loanAnnualInterestBps: 1400,
    });
    expect(life.hypotheticalLoanPaise).toBe(5_950_000);
    expect(life.estimatedMonthlyInstallmentPaise).toBeGreaterThan(0);

    const travel = calculateTravelPlan(assessment, {
      destinationLabel: "Konkan Family Trip",
      travelersCount: 3,
      monthsUntilTrip: 6,
      travelTicketPaise: 400_000,
      accommodationPaise: 600_000,
      transportLocalPaise: 200_000,
      foodPaise: 300_000,
      activitiesPaise: 150_000,
      emergencyReservePct: 15,
    });
    expect(travel.totalRequiredPaise).toBeGreaterThan(travel.baseTripCostPaise);
    expect(travel.requiredMonthlySavingsPaise).toBeGreaterThan(0);

    const wrapped = generateWrappedReview(bundle.incomes, bundle.expenses, bundle.savingsGoals, assessment, "annual");
    expect(wrapped.totalIncomePaise).toBeGreaterThan(0);
    expect(wrapped.milestones.length).toBeGreaterThan(0);
  });
});
