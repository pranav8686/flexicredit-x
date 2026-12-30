import type {
  CalendarDate,
  ExpenseCategory,
  ExpenseRecord,
  IncomeFrequency,
  IncomeRecord,
  IncomeSourceType,
  ObligationRecord,
  Paise,
  SavingsGoal,
  UserProfile,
  WorkerCategory,
} from "@flexicredit/shared-types";
import {
  addDaysCalendar,
  createSeededRng,
  getTodayIST,
  randomIntInclusive,
} from "@flexicredit/utilities";

export interface CuratedDemoProfileSpec {
  id: string;
  label: string;
  subtitle: string;
  workerCategory: WorkerCategory;
  incomeFrequency: IncomeFrequency;
  displayName: string;
  cityLabel: string;
  liquidBalancePaise: Paise;
  emergencyFundPaise: Paise;
  seed: number;
  meanWeeklyIncomePaise: Paise;
  volatilitySpread: number; // 0.1 = stable, 0.75 = volatile
  zeroWeekProbability: number;
  monthlyRentPaise: Paise;
  dailyGroceriesPaise: Paise;
  dailyFuelOrBusinessPaise: Paise;
  existingMonthlyEmiPaise: Paise;
  primarySource: { name: string; type: IncomeSourceType };
  secondarySource?: { name: string; type: IncomeSourceType; share: number };
  seasonalMonsoonDip?: boolean;
  lumpSumFreelance?: boolean;
}

export interface GeneratedProfileBundle {
  specId: string;
  label: string;
  subtitle: string;
  profile: UserProfile;
  incomes: IncomeRecord[];
  expenses: ExpenseRecord[];
  obligations: ObligationRecord[];
  savingsGoals: SavingsGoal[];
}

export const CURATED_DEMO_SPECS: CuratedDemoProfileSpec[] = [
  {
    id: "curated_volatile_delivery",
    label: "Aarav — Volatile Delivery Partner",
    subtitle: "Irregular multi-app payouts, festival spikes, rainy zero-day gaps & fuel costs",
    workerCategory: "delivery_partner",
    incomeFrequency: "weekly",
    displayName: "Aarav Kulkarni",
    cityLabel: "Pune, MH",
    liquidBalancePaise: 620_000, // ₹6,200
    emergencyFundPaise: 900_000, // ₹9,000
    seed: 202601,
    meanWeeklyIncomePaise: 740_000, // ~₹31k avg with high swings
    volatilitySpread: 0.68,
    zeroWeekProbability: 0.14,
    monthlyRentPaise: 480_000,
    dailyGroceriesPaise: 17_000,
    dailyFuelOrBusinessPaise: 12_000,
    existingMonthlyEmiPaise: 180_000, // ₹1,800 two-wheeler EMI
    primarySource: { name: "SwiftBox Delivery", type: "delivery_payout" },
    secondarySource: { name: "QuickCart Express", type: "incentive", share: 0.28 },
    seasonalMonsoonDip: true,
  },
  {
    id: "curated_stable_delivery",
    label: "Sandeep — Stable Delivery Partner",
    subtitle: "Consistent 6-day shifts across two platforms with steady surplus",
    workerCategory: "delivery_partner",
    incomeFrequency: "weekly",
    displayName: "Sandeep Nair",
    cityLabel: "Bengaluru, KA",
    liquidBalancePaise: 1_250_000,
    emergencyFundPaise: 2_400_000,
    seed: 202602,
    meanWeeklyIncomePaise: 650_000,
    volatilitySpread: 0.14,
    zeroWeekProbability: 0.0,
    monthlyRentPaise: 700_000,
    dailyGroceriesPaise: 22_000,
    dailyFuelOrBusinessPaise: 11_000,
    existingMonthlyEmiPaise: 0,
    primarySource: { name: "MetroParcel", type: "delivery_payout" },
    secondarySource: { name: "CityGrocer", type: "delivery_payout", share: 0.35 },
  },
  {
    id: "curated_freelancer",
    label: "Meera — Irregular Freelancer",
    subtitle: "Lumpy milestone payments with 18-day payment gaps between client invoices",
    workerCategory: "freelancer",
    incomeFrequency: "irregular",
    displayName: "Meera Deshmukh",
    cityLabel: "Mumbai, MH",
    liquidBalancePaise: 1_600_000,
    emergencyFundPaise: 2_000_000,
    seed: 202603,
    meanWeeklyIncomePaise: 750_000,
    volatilitySpread: 0.85,
    zeroWeekProbability: 0.38,
    monthlyRentPaise: 1_100_000,
    dailyGroceriesPaise: 28_000,
    dailyFuelOrBusinessPaise: 8_000,
    existingMonthlyEmiPaise: 0,
    primarySource: { name: "Design Retainer Clients", type: "freelance_payment" },
    secondarySource: { name: "Local Print Consulting", type: "freelance_payment", share: 0.25 },
    lumpSumFreelance: true,
  },
  {
    id: "curated_construction_seasonal",
    label: "Ramesh — Seasonal Construction Worker",
    subtitle: "Strong winter/summer project stretches contrasted with monsoon work stoppage",
    workerCategory: "construction_worker",
    incomeFrequency: "daily",
    displayName: "Ramesh Yadav",
    cityLabel: "Nagpur, MH",
    liquidBalancePaise: 420_000,
    emergencyFundPaise: 600_000,
    seed: 202604,
    meanWeeklyIncomePaise: 440_000,
    volatilitySpread: 0.58,
    zeroWeekProbability: 0.18,
    monthlyRentPaise: 400_000,
    dailyGroceriesPaise: 21_000,
    dailyFuelOrBusinessPaise: 4_000,
    existingMonthlyEmiPaise: 120_000,
    primarySource: { name: "Site Contracting Wages", type: "daily_wage" },
    seasonalMonsoonDip: true,
  },
  {
    id: "curated_driver_fuel",
    label: "Imran — Ride-Sharing Driver",
    subtitle: "High gross earnings offset by daily CNG/fuel and vehicle maintenance costs",
    workerCategory: "ride_sharing_driver",
    incomeFrequency: "daily",
    displayName: "Imran Sheikh",
    cityLabel: "Hyderabad, TS",
    liquidBalancePaise: 680_000,
    emergencyFundPaise: 1_100_000,
    seed: 202605,
    meanWeeklyIncomePaise: 820_000,
    volatilitySpread: 0.34,
    zeroWeekProbability: 0.05,
    monthlyRentPaise: 750_000,
    dailyGroceriesPaise: 26_000,
    dailyFuelOrBusinessPaise: 32_000,
    existingMonthlyEmiPaise: 450_000,
    primarySource: { name: "CityCab Rides", type: "ride_sharing_earning" },
    secondarySource: { name: "Airport Shuttle Bonus", type: "bonus", share: 0.2 },
  },
  {
    id: "curated_street_vendor",
    label: "Lakshmi — Street Food Vendor",
    subtitle: "Daily cash micro-sales with morning wholesale inventory purchases",
    workerCategory: "street_vendor",
    incomeFrequency: "daily",
    displayName: "Lakshmi Devi",
    cityLabel: "Jaipur, RJ",
    liquidBalancePaise: 490_000,
    emergencyFundPaise: 950_000,
    seed: 202606,
    meanWeeklyIncomePaise: 490_000,
    volatilitySpread: 0.3,
    zeroWeekProbability: 0.04,
    monthlyRentPaise: 420_000,
    dailyGroceriesPaise: 18_000,
    dailyFuelOrBusinessPaise: 21_000,
    existingMonthlyEmiPaise: 0,
    primarySource: { name: "Evening Stall Cash Sales", type: "cash_earning" },
    secondarySource: { name: "Festival Catering", type: "seasonal_income", share: 0.15 },
  },
  {
    id: "curated_small_business",
    label: "Vikram — Small Tailoring Shop Owner",
    subtitle: "Multi-source store + online tailoring orders with seasonal festival peaks",
    workerCategory: "small_business_owner",
    incomeFrequency: "weekly",
    displayName: "Vikram Joshi",
    cityLabel: "Indore, MP",
    liquidBalancePaise: 1_550_000,
    emergencyFundPaise: 2_800_000,
    seed: 202607,
    meanWeeklyIncomePaise: 900_000,
    volatilitySpread: 0.36,
    zeroWeekProbability: 0.03,
    monthlyRentPaise: 850_000,
    dailyGroceriesPaise: 27_000,
    dailyFuelOrBusinessPaise: 24_000,
    existingMonthlyEmiPaise: 250_000,
    primarySource: { name: "Shop Counter Revenue", type: "business_revenue" },
    secondarySource: { name: "Boutique Alterations", type: "business_revenue", share: 0.32 },
  },
  {
    id: "curated_zero_surplus",
    label: "Kiran — Insufficient Surplus Case",
    subtitle: "Existing EMIs + rising medical/household costs leave zero safe borrowing room",
    workerCategory: "daily_wage_worker",
    incomeFrequency: "weekly",
    displayName: "Kiran More",
    cityLabel: "Nashik, MH",
    liquidBalancePaise: 140_000, // ₹1,400
    emergencyFundPaise: 100_000, // ₹1,000
    seed: 202608,
    meanWeeklyIncomePaise: 320_000, // ~₹13,800/mo
    volatilitySpread: 0.55,
    zeroWeekProbability: 0.15,
    monthlyRentPaise: 520_000,
    dailyGroceriesPaise: 22_000,
    dailyFuelOrBusinessPaise: 5_000,
    existingMonthlyEmiPaise: 380_000,
    primarySource: { name: "Warehouse Shift Wages", type: "daily_wage" },
  },
];

export function generateBundleFromSpec(
  spec: CuratedDemoProfileSpec,
  uidOverride?: string,
  monthsHistory = 12,
  asOfDate: CalendarDate = getTodayIST(),
): GeneratedProfileBundle {
  const rng = createSeededRng(spec.seed);
  const uid = uidOverride ?? spec.id;
  const totalDays = monthsHistory * 30;
  const startDate = addDaysCalendar(asOfDate, -(totalDays - 1));

  const profile: UserProfile = {
    uid,
    displayName: spec.displayName,
    email: `${spec.id}@synthetic.flexicredit.local`,
    workerCategory: spec.workerCategory,
    incomeFrequency: spec.incomeFrequency,
    preferredLanguage: "en",
    interfaceMode: "professional",
    timezone: "Asia/Kolkata",
    cityLabel: spec.cityLabel,
    isSyntheticDemo: true,
    demoProfileId: spec.id,
    currentLiquidBalancePaise: spec.liquidBalancePaise,
    emergencyFundBalancePaise: spec.emergencyFundPaise,
    onboardingCompleted: true,
    dataRevision: 1,
    revision: 1,
    idempotencyKey: `profile_${spec.id}`,
    sourceDevice: "script",
    clientUpdatedAt: `${asOfDate}T09:00:00.000Z`,
    schemaVersion: "1.0.0",
    createdAt: `${startDate}T09:00:00.000Z`,
  };

  const incomes: IncomeRecord[] = [];
  const expenses: ExpenseRecord[] = [];

  for (let d = 0; d < totalDays; d++) {
    const date = addDaysCalendar(startDate, d);
    const monthNum = Number(date.slice(5, 7));
    const dom = Number(date.slice(8, 10));

    // Seasonal monsoon modulation (Jul-Aug)
    const monsoonFactor = spec.seasonalMonsoonDip && (monthNum === 7 || monthNum === 8) ? 0.62 : 1.0;

    // Income generation cadence
    const emitWeeklyPayout = d % 7 === 6;
    const emitLumpSum = spec.lumpSumFreelance && (dom === 11 || dom === 26);

    if (spec.lumpSumFreelance ? emitLumpSum : emitWeeklyPayout) {
      if (rng() >= spec.zeroWeekProbability) {
        const multiplier = Math.max(0.25, 1 + (rng() * 2 - 1) * spec.volatilitySpread);
        const baseAmt = spec.lumpSumFreelance ? spec.meanWeeklyIncomePaise * 2.1 : spec.meanWeeklyIncomePaise;
        const totalPayout = Math.round(baseAmt * multiplier * monsoonFactor);

        const secShare = spec.secondarySource?.share ?? 0;
        const primaryAmt = Math.round(totalPayout * (1 - secShare));
        const secAmt = totalPayout - primaryAmt;

        incomes.push({
          id: `inc_${uid}_${d}_p`,
          uid,
          date,
          amountPaise: primaryAmt,
          sourceType: spec.primarySource.type,
          sourceName: spec.primarySource.name,
          description: `Synthetic payout — ${spec.primarySource.name}`,
          isRecurring: false,
          isReimbursementOrTransfer: false,
          classifierConfidence: 0.96,
          revision: 1,
          idempotencyKey: `inc_${uid}_${d}_p`,
          sourceDevice: "script",
          clientUpdatedAt: `${date}T18:00:00.000Z`,
          schemaVersion: "1.0.0",
        });

        if (spec.secondarySource && secAmt > 0) {
          incomes.push({
            id: `inc_${uid}_${d}_s`,
            uid,
            date,
            amountPaise: secAmt,
            sourceType: spec.secondarySource.type,
            sourceName: spec.secondarySource.name,
            description: `Synthetic secondary payout — ${spec.secondarySource.name}`,
            isRecurring: false,
            isReimbursementOrTransfer: false,
            classifierConfidence: 0.92,
            revision: 1,
            idempotencyKey: `inc_${uid}_${d}_s`,
            sourceDevice: "script",
            clientUpdatedAt: `${date}T19:00:00.000Z`,
            schemaVersion: "1.0.0",
          });
        }
      }
    }

    // Monthly housing rent on 3rd
    if (dom === 3 && spec.monthlyRentPaise > 0) {
      expenses.push({
        id: `exp_${uid}_${d}_rent`,
        uid,
        date,
        amountPaise: spec.monthlyRentPaise,
        category: "housing",
        nature: "essential",
        description: "Synthetic monthly rent & utilities",
        isRecurring: true,
        classifierConfidence: 0.99,
        revision: 1,
        idempotencyKey: `exp_${uid}_${d}_rent`,
        sourceDevice: "script",
        clientUpdatedAt: `${date}T10:00:00.000Z`,
        schemaVersion: "1.0.0",
      });
    }

    // Existing EMI on 5th
    if (dom === 5 && spec.existingMonthlyEmiPaise > 0) {
      expenses.push({
        id: `exp_${uid}_${d}_emi`,
        uid,
        date,
        amountPaise: spec.existingMonthlyEmiPaise,
        category: "existing_emi",
        nature: "obligation",
        description: "Existing recurring installment",
        isRecurring: true,
        classifierConfidence: 0.98,
        revision: 1,
        idempotencyKey: `exp_${uid}_${d}_emi`,
        sourceDevice: "script",
        clientUpdatedAt: `${date}T10:30:00.000Z`,
        schemaVersion: "1.0.0",
      });
    }

    // Groceries & household essentials every 3 days
    if (d % 3 === 1) {
      const jitter = 0.85 + rng() * 0.35;
      expenses.push({
        id: `exp_${uid}_${d}_groc`,
        uid,
        date,
        amountPaise: Math.round(spec.dailyGroceriesPaise * 3 * jitter),
        category: "groceries",
        nature: "essential",
        description: "Groceries & household food",
        isRecurring: false,
        classifierConfidence: 0.94,
        revision: 1,
        idempotencyKey: `exp_${uid}_${d}_groc`,
        sourceDevice: "script",
        clientUpdatedAt: `${date}T17:00:00.000Z`,
        schemaVersion: "1.0.0",
      });
    }

    // Business/fuel cost every 4 days
    if (d % 4 === 2 && spec.dailyFuelOrBusinessPaise > 0) {
      const jitter = 0.8 + rng() * 0.4;
      const cat: ExpenseCategory =
        spec.workerCategory === "delivery_partner" || spec.workerCategory === "ride_sharing_driver"
          ? "fuel"
          : "business_cost";
      expenses.push({
        id: `exp_${uid}_${d}_biz`,
        uid,
        date,
        amountPaise: Math.round(spec.dailyFuelOrBusinessPaise * 4 * jitter),
        category: cat,
        nature: "business_cost",
        description: cat === "fuel" ? "Synthetic work fuel refill" : "Synthetic work supplies",
        isRecurring: false,
        classifierConfidence: 0.91,
        revision: 1,
        idempotencyKey: `exp_${uid}_${d}_biz`,
        sourceDevice: "script",
        clientUpdatedAt: `${date}T14:00:00.000Z`,
        schemaVersion: "1.0.0",
      });
    }
  }

  const obligations: ObligationRecord[] =
    spec.existingMonthlyEmiPaise > 0
      ? [
          {
            id: `ob_${uid}_1`,
            uid,
            lenderLabel: "Existing Synthetic Equipment/Vehicle EMI",
            monthlyOrPeriodicAmountPaise: spec.existingMonthlyEmiPaise,
            frequency: "monthly",
            dueDayOfMonthOrWeek: 5,
            remainingPrincipalPaise: spec.existingMonthlyEmiPaise * 8,
            remainingInstallments: 8,
            active: true,
            revision: 1,
            idempotencyKey: `ob_${uid}_1`,
            sourceDevice: "script",
            clientUpdatedAt: `${asOfDate}T09:00:00.000Z`,
            schemaVersion: "1.0.0",
          },
        ]
      : [];

  const savingsGoals: SavingsGoal[] = [
    {
      id: `goal_${uid}_ef`,
      uid,
      title: "14-Day Emergency Reserve",
      category: "emergency_fund",
      targetAmountPaise: Math.max(1_500_000, spec.monthlyRentPaise * 2),
      currentAmountPaise: spec.emergencyFundPaise,
      monthlyTargetContributionPaise: 150_000,
      targetDate: addDaysCalendar(asOfDate, 120),
      contributions: [
        {
          id: `contrib_${uid}_1`,
          date: addDaysCalendar(asOfDate, -15),
          amountPaise: 100_000,
          note: "Bi-weekly reserve top-up",
        },
      ],
      revision: 1,
      idempotencyKey: `goal_${uid}_ef`,
      sourceDevice: "script",
      clientUpdatedAt: `${asOfDate}T09:00:00.000Z`,
      schemaVersion: "1.0.0",
    },
  ];

  return {
    specId: spec.id,
    label: spec.label,
    subtitle: spec.subtitle,
    profile,
    incomes: incomes.sort((a, b) => (a.date < b.date ? 1 : -1)),
    expenses: expenses.sort((a, b) => (a.date < b.date ? 1 : -1)),
    obligations,
    savingsGoals,
  };
}

/**
 * Generates a deterministic cohort of 500..5000 synthetic profiles for fairness and benchmark studies.
 */
export function generateSyntheticCohort(
  count = 500,
  seed = 7777,
  monthsHistory = 12,
  asOfDate: CalendarDate = getTodayIST(),
): GeneratedProfileBundle[] {
  const rng = createSeededRng(seed);
  const clampedCount = Math.max(10, Math.min(5000, count));
  const bundles: GeneratedProfileBundle[] = [];

  for (let i = 0; i < clampedCount; i++) {
    const baseSpec = CURATED_DEMO_SPECS[i % CURATED_DEMO_SPECS.length]!;
    const incomeScale = 0.75 + rng() * 0.65;
    const volDelta = (rng() - 0.5) * 0.25;
    const spec: CuratedDemoProfileSpec = {
      ...baseSpec,
      id: `cohort_${i + 1}`,
      displayName: `Synthetic Worker #${i + 1}`,
      seed: seed + i * 31,
      meanWeeklyIncomePaise: Math.round(baseSpec.meanWeeklyIncomePaise * incomeScale),
      volatilitySpread: Math.max(0.1, Math.min(0.95, baseSpec.volatilitySpread + volDelta)),
      liquidBalancePaise: randomIntInclusive(rng, 150_000, 1_800_000),
      emergencyFundPaise: randomIntInclusive(rng, 100_000, 2_500_000),
    };
    bundles.push(generateBundleFromSpec(spec, spec.id, monthsHistory, asOfDate));
  }

  return bundles;
}
