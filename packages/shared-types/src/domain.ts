/**
 * Integer paise representation (100 paise = ₹1 INR).
 * Always use integers for financial arithmetic to eliminate floating-point drift.
 */
export type Paise = number;

/** Explicit calendar date in YYYY-MM-DD anchored to Asia/Kolkata display context. */
export type CalendarDate = string;

export type SupportedLanguage = "en" | "hi" | "mr";

export type InterfaceMode = "professional" | "simple";

export type RuntimeMode = "full_cloud" | "budget_demo";

export type DevicePlatform = "web" | "mobile" | "cloud_function" | "script";

export type WorkerCategory =
  | "delivery_partner"
  | "ride_sharing_driver"
  | "freelancer"
  | "daily_wage_worker"
  | "construction_worker"
  | "small_business_owner"
  | "street_vendor"
  | "seasonal_worker"
  | "independent_professional"
  | "self_employed_worker";

export type IncomeFrequency = "daily" | "weekly" | "biweekly" | "monthly" | "irregular";

export type IncomeSourceType =
  | "delivery_payout"
  | "ride_sharing_earning"
  | "daily_wage"
  | "freelance_payment"
  | "business_revenue"
  | "incentive"
  | "bonus"
  | "cash_earning"
  | "seasonal_income"
  | "other_synthetic";

export type ExpenseCategory =
  | "housing"
  | "food"
  | "groceries"
  | "transportation"
  | "fuel"
  | "healthcare"
  | "education"
  | "electricity"
  | "family_support"
  | "insurance"
  | "existing_emi"
  | "business_cost"
  | "entertainment"
  | "other";

export type ExpenseNature = "essential" | "discretionary" | "business_cost" | "obligation" | "transfer";

export type VolatilityClassification =
  | "stable"
  | "mildly_irregular"
  | "moderately_volatile"
  | "highly_volatile"
  | "insufficient_information";

export type StressClassification =
  | "no_projected_issue"
  | "monitor"
  | "caution"
  | "high_projected_stress"
  | "insufficient_data";

export type RepaymentFrequency = "weekly" | "fortnightly" | "monthly" | "payout_aligned";

export interface SyncMetadata {
  revision: number;
  idempotencyKey: string;
  sourceDevice: DevicePlatform;
  clientUpdatedAt: string;
  serverUpdatedAt?: string | null;
  schemaVersion: string;
}

export interface UserProfile extends SyncMetadata {
  uid: string;
  displayName: string;
  email?: string | null;
  workerCategory: WorkerCategory;
  incomeFrequency: IncomeFrequency;
  preferredLanguage: SupportedLanguage;
  interfaceMode: InterfaceMode;
  timezone: string;
  cityLabel?: string;
  isSyntheticDemo: boolean;
  demoProfileId?: string | null;
  currentLiquidBalancePaise: Paise;
  emergencyFundBalancePaise: Paise;
  onboardingCompleted: boolean;
  role?: "user" | "admin";
  dataRevision: number;
  createdAt: string;
  themeId?:
    | "nordic-emerald"
    | "sapphire-porcelain"
    | "cobalt-mint"
    | "marine-coral"
    | "graphite-gold"
    | "espresso-copper"
    | "oxblood-ivory"
    | "titanium-bronze"
    | "petrol-sandstone"
    | "mocha-terracotta";
  appearanceMode?: "light" | "dark" | "system";
  workspaceScope?: "personal" | "business" | "combined";
  lowPerformanceMode?: boolean;
  completedLearnIds?: string[];
  studioWidgetOrder?: string[];
  studioHiddenWidgets?: string[];
  studioDensity?: "comfortable" | "compact";
  pulseCadence?: "daily" | "weekly" | "monthly";
  androidWidgetShowBalances?: boolean;
}

export interface IncomeRecord extends SyncMetadata {
  id: string;
  uid: string;
  date: CalendarDate;
  amountPaise: Paise;
  sourceType: IncomeSourceType;
  sourceName: string;
  description: string;
  isRecurring: boolean;
  isReimbursementOrTransfer: boolean;
  confirmedZeroDay?: boolean;
  classifierConfidence?: number;
  consentId?: string | null;
  deleted?: boolean;
  workspaceScope?: "personal" | "business";
}

export interface ExpenseRecord extends SyncMetadata {
  id: string;
  uid: string;
  date: CalendarDate;
  amountPaise: Paise;
  category: ExpenseCategory;
  nature: ExpenseNature;
  description: string;
  isRecurring: boolean;
  classifierConfidence?: number;
  consentId?: string | null;
  deleted?: boolean;
  workspaceScope?: "personal" | "business";
}

export interface ObligationRecord extends SyncMetadata {
  id: string;
  uid: string;
  lenderLabel: string;
  monthlyOrPeriodicAmountPaise: Paise;
  frequency: RepaymentFrequency;
  dueDayOfMonthOrWeek: number;
  remainingPrincipalPaise: Paise;
  remainingInstallments: number;
  active: boolean;
}

export interface SavingsGoal extends SyncMetadata {
  id: string;
  uid: string;
  title: string;
  category:
    | "emergency_fund"
    | "vehicle_maintenance"
    | "education"
    | "healthcare"
    | "business_equipment"
    | "family_expenses";
  targetAmountPaise: Paise;
  currentAmountPaise: Paise;
  monthlyTargetContributionPaise: Paise;
  targetDate?: CalendarDate | null;
  contributions: Array<{
    id: string;
    date: CalendarDate;
    amountPaise: Paise;
    note?: string;
  }>;
}

export type ConsentStatus = "active" | "revoked" | "expired";

export interface MockConsentRecord extends SyncMetadata {
  id: string;
  uid: string;
  institutionId: string;
  institutionName: string;
  accountMaskedNumbers: string[];
  dataScopes: Array<"income_payouts" | "expense_transactions" | "balances" | "recurring_obligations">;
  purpose: string;
  dateRangeStart: CalendarDate;
  dateRangeEnd: CalendarDate;
  expiresAt: string;
  status: ConsentStatus;
  consentReceiptHash: string;
  importedRecordCount: number;
  lastSyncedAt?: string | null;
}

export interface NotificationItem extends SyncMetadata {
  id: string;
  uid: string;
  category:
    | "financial_insight"
    | "upcoming_repayment"
    | "income_update"
    | "expense_update"
    | "savings_milestone"
    | "payout_delay"
    | "stress_warning"
    | "consent_expiry"
    | "system_sync";
  severity: "info" | "caution" | "warning";
  title: string;
  message: string;
  deepLink: string;
  read: boolean;
  dismissed: boolean;
  dedupeKey: string;
  createdAt: string;
}

export interface FinancialJournalEntry extends SyncMetadata {
  id: string;
  uid: string;
  date: CalendarDate;
  title: string;
  note: string;
  tag: "income_shock" | "milestone" | "goal" | "reflection";
}

export interface PolicyConfig {
  policyVersion: string;
  engineVersion: string;
  minHistoryDays: number;
  minIncomeEvents: number;
  volatilityThresholdsPct: {
    stableMax: number;
    mildlyIrregularMax: number;
    moderatelyVolatileMax: number;
  };
  safetyFactorsByVolatility: Record<VolatilityClassification, number>;
  minimumCashBufferDays: number;
  requiredEmergencySavingsRateBps: number;
  baselineInstallmentToIncomeRatioBps: number;
  defaultAnnualInterestBps: number;
  defaultLoanMonths: number;
}
