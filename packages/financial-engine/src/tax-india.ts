import type {
  Paise,
  SupportedIndiaTaxFY,
  TaxCalculationInput,
  TaxCalculationResult,
  TaxSlabBreakdownRow,
} from "@flexicredit/shared-types";

interface SlabRule {
  upToPaise: Paise; // Infinity for top bracket
  ratePct: number;
  label: string;
}

const SLAB_CONFIGS: Record<
  SupportedIndiaTaxFY,
  {
    versionLabel: string;
    newRegimeStdDeductionPaise: Paise;
    oldRegimeStdDeductionPaise: Paise;
    newRegimeSlabs: SlabRule[];
    oldRegimeSlabs: SlabRule[];
    newRegime87AThresholdPaise: Paise;
    oldRegime87AThresholdPaise: Paise;
  }
> = {
  FY_2024_25: {
    versionLabel: "India Finance (No. 2) Act, 2024 (AY 2025-26)",
    newRegimeStdDeductionPaise: 7_500_000, // ₹75,000
    oldRegimeStdDeductionPaise: 5_000_000, // ₹50,000
    newRegime87AThresholdPaise: 70_000_000, // ₹7,00,000
    oldRegime87AThresholdPaise: 50_000_000, // ₹5,00,000
    newRegimeSlabs: [
      { upToPaise: 30_000_000, ratePct: 0, label: "Up to ₹3,00,000" },
      { upToPaise: 70_000_000, ratePct: 5, label: "₹3,00,001 – ₹7,00,000" },
      { upToPaise: 100_000_000, ratePct: 10, label: "₹7,00,001 – ₹10,00,000" },
      { upToPaise: 120_000_000, ratePct: 15, label: "₹10,00,001 – ₹12,00,000" },
      { upToPaise: 150_000_000, ratePct: 20, label: "₹12,00,001 – ₹15,00,000" },
      { upToPaise: Number.POSITIVE_INFINITY, ratePct: 30, label: "Above ₹15,00,000" },
    ],
    oldRegimeSlabs: [
      { upToPaise: 25_000_000, ratePct: 0, label: "Up to ₹2,50,000" },
      { upToPaise: 50_000_000, ratePct: 5, label: "₹2,50,001 – ₹5,00,000" },
      { upToPaise: 100_000_000, ratePct: 20, label: "₹5,00,001 – ₹10,00,000" },
      { upToPaise: Number.POSITIVE_INFINITY, ratePct: 30, label: "Above ₹10,00,000" },
    ],
  },
  FY_2025_26: {
    versionLabel: "India Finance Act, 2025 (AY 2026-27)",
    newRegimeStdDeductionPaise: 7_500_000, // ₹75,000
    oldRegimeStdDeductionPaise: 5_000_000, // ₹50,000
    newRegime87AThresholdPaise: 120_000_000, // ₹12,00,000 resident threshold (up to ₹60,000 rebate)
    oldRegime87AThresholdPaise: 50_000_000, // ₹5,00,000
    newRegimeSlabs: [
      { upToPaise: 40_000_000, ratePct: 0, label: "Up to ₹4,00,000" },
      { upToPaise: 80_000_000, ratePct: 5, label: "₹4,00,001 – ₹8,00,000" },
      { upToPaise: 120_000_000, ratePct: 10, label: "₹8,00,001 – ₹12,00,000" },
      { upToPaise: 160_000_000, ratePct: 15, label: "₹12,00,001 – ₹16,00,000" },
      { upToPaise: 200_000_000, ratePct: 20, label: "₹16,00,001 – ₹20,00,000" },
      { upToPaise: 240_000_000, ratePct: 25, label: "₹20,00,001 – ₹24,00,000" },
      { upToPaise: Number.POSITIVE_INFINITY, ratePct: 30, label: "Above ₹24,00,000" },
    ],
    oldRegimeSlabs: [
      { upToPaise: 25_000_000, ratePct: 0, label: "Up to ₹2,50,000" },
      { upToPaise: 50_000_000, ratePct: 5, label: "₹2,50,001 – ₹5,00,000" },
      { upToPaise: 100_000_000, ratePct: 20, label: "₹5,00,001 – ₹10,00,000" },
      { upToPaise: Number.POSITIVE_INFINITY, ratePct: 30, label: "Above ₹10,00,000" },
    ],
  },
};

export function estimateIndiaTax(input: TaxCalculationInput): TaxCalculationResult {
  const cfg = SLAB_CONFIGS[input.financialYear];
  const businessNet = Math.max(0, input.grossAnnualIncomePaise - input.allowableBusinessExpensesPaise);

  const stdDeduction = input.isSalariedForStandardDeduction
    ? input.regime === "new"
      ? cfg.newRegimeStdDeductionPaise
      : cfg.oldRegimeStdDeductionPaise
    : 0;

  const cap80C = input.regime === "old" ? Math.min(15_000_000, Math.max(0, input.section80CPaise)) : 0; // max ₹1.5L
  const cap80D = input.regime === "old" ? Math.min(5_000_000, Math.max(0, input.section80DPaise)) : 0; // max ₹50k illustrative cap

  const deductionsAppliedPaise = stdDeduction + cap80C + cap80D;
  const netTaxableIncomePaise = Math.max(0, businessNet - deductionsAppliedPaise);

  const slabs = input.regime === "new" ? cfg.newRegimeSlabs : cfg.oldRegimeSlabs;
  const breakdown: TaxSlabBreakdownRow[] = [];
  let prevCap = 0;
  let slabTaxPaise = 0;

  for (const slab of slabs) {
    if (netTaxableIncomePaise <= prevCap) break;
    const upper = Math.min(netTaxableIncomePaise, slab.upToPaise);
    const slice = Math.max(0, upper - prevCap);
    const taxPaise = Math.round((slice * slab.ratePct) / 100);
    slabTaxPaise += taxPaise;
    breakdown.push({
      slabLabel: slab.label,
      ratePct: slab.ratePct,
      taxableSlicePaise: slice,
      taxPaise,
    });
    prevCap = slab.upToPaise;
  }

  const rebateThreshold =
    input.regime === "new" ? cfg.newRegime87AThresholdPaise : cfg.oldRegime87AThresholdPaise;
  const section87ARebatePaise = netTaxableIncomePaise <= rebateThreshold ? slabTaxPaise : 0;
  const afterRebate = Math.max(0, slabTaxPaise - section87ARebatePaise);
  const healthAndEducationCessPaise = Math.round(afterRebate * 0.04);
  const totalEstimatedTaxPaise = afterRebate + healthAndEducationCessPaise;
  const effectiveRatePct =
    input.grossAnnualIncomePaise > 0
      ? Math.round((totalEstimatedTaxPaise / input.grossAnnualIncomePaise) * 1000) / 10
      : 0;

  return {
    financialYear: input.financialYear,
    regime: input.regime,
    ruleVersionLabel: cfg.versionLabel,
    netTaxableIncomePaise,
    deductionsAppliedPaise,
    slabTaxPaise,
    section87ARebatePaise,
    healthAndEducationCessPaise,
    totalEstimatedTaxPaise,
    effectiveRatePct,
    breakdown,
    disclaimer:
      "Informational estimate based on standard Indian slab rates and 4% cess without surcharge/special-rate capital gains adjustments. Not professional tax advice or filing.",
  };
}
