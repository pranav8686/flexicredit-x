import type { BudgetPlan } from "./v3.js";
import type { CalendarDate, ExpenseCategory, IncomeSourceType, Paise, SupportedLanguage, SyncMetadata } from "./domain.js";

export type ThemeId =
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

export type AppearanceMode = "light" | "dark" | "system";
export type FinanceWorkspaceScope = "personal" | "business" | "combined";

export interface FlexiStudioPreferences {
  widgetOrder: string[];
  hiddenWidgets: string[];
  density: "comfortable" | "compact";
  lowPerformanceMode: boolean;
  favoriteTools: string[];
  pulseCadence: "daily" | "weekly" | "monthly";
  androidWidgetShowBalances: boolean;
}

export interface BusinessInvoiceRecord extends SyncMetadata {
  id: string;
  uid: string;
  invoiceNumber: string;
  clientName: string;
  description: string;
  amountPaise: Paise;
  issuedDate: CalendarDate;
  dueDate: CalendarDate;
  status: "draft" | "sent" | "paid" | "overdue";
  sourceType: IncomeSourceType;
}

export interface BusinessProfitLossSummary {
  grossBusinessRevenuePaise: Paise;
  operatingExpensesPaise: Paise;
  fuelAndTransportPaise: Paise;
  equipmentCostsPaise: Paise;
  netOperatingProfitPaise: Paise;
  profitMarginPct: number;
  outstandingReceivablesPaise: Paise;
  overdueReceivablesPaise: Paise;
  excludedInternalTransfersPaise: Paise;
  businessEmergencyReserveTargetPaise: Paise;
  personalIncomePaise: Paise;
  personalExpensesPaise: Paise;
}

export interface SubscriptionPattern {
  id: string;
  name: string;
  category: ExpenseCategory;
  cadence: "weekly" | "monthly";
  averageAmountPaise: Paise;
  annualizedCostPaise: Paise;
  lastChargedDate: CalendarDate;
  nextExpectedDate: CalendarDate;
  priceChangePct: number;
  possibleDuplicateOf?: string;
  confirmedByUser: boolean;
  occurrences: number;
}

export interface VaultDocumentRecord extends SyncMetadata {
  id: string;
  uid: string;
  title: string;
  folder: "statements" | "reports" | "invoices" | "receipts" | "budgets";
  tags: string[];
  createdAtDate: CalendarDate;
  amountPaise?: Paise;
  summaryText: string;
  format: "pdf" | "csv" | "json" | "image" | "synthetic_note";
}

export type FamilyRole = "owner" | "editor" | "viewer";

export interface FamilyWorkspaceMember {
  uid: string;
  displayName: string;
  email?: string;
  role: FamilyRole;
  joinedAt: string;
}

export interface FamilySharedGoal {
  id: string;
  title: string;
  targetPaise: Paise;
  savedPaise: Paise;
  targetDate: CalendarDate;
}

export interface FamilySharedBudget {
  id: string;
  title: string;
  monthlyLimitPaise: Paise;
  spentPaise: Paise;
}

export interface FamilyInvite {
  id: string;
  code: string;
  role: "editor" | "viewer";
  invitedEmail?: string;
  expiresAt: string;
  status: "pending" | "accepted" | "revoked" | "expired";
}

export interface FamilyWorkspace {
  id: string;
  name: string;
  ownerUid: string;
  memberUids?: string[];
  members: Record<string, FamilyWorkspaceMember>;
  sharedGoals: FamilySharedGoal[];
  sharedBudgets: FamilySharedBudget[];
  invites: FamilyInvite[];
  updatedAt: string;
}

export interface RecoveryPlanInput {
  lostIncomeWeeks: number;
  emergencyMedicalOrRepairPaise: Paise;
  operatingCostIncreasePct: number;
  payoutDelayDays: number;
  essentialCutPct: number;
}

export interface RecoveryPlanResult {
  totalShockPaise: Paise;
  availableReservePaise: Paise;
  reserveCoverageDays: number;
  projectedShortfallPaise: Paise;
  estimatedRecoveryMonths: number;
  revisedEssentialMonthlyPaise: Paise;
  revisedSafeInstallmentPaise: Paise;
  recommendedActions: string[];
  disclaimer: string;
}

export interface OpportunityScenarioInput {
  label: string;
  extraMonthlyRevenuePaise: Paise;
  extraOperatingCostPaise: Paise;
  upfrontEquipmentPaise: Paise;
  uncertaintyHaircutPct: number;
}

export interface OpportunityScenarioResult {
  netMonthlyGainExpectedPaise: Paise;
  netMonthlyGainConservativePaise: Paise;
  paybackMonths: number | null;
  improvedSurplusPaise: Paise;
  tradeOffSummary: string;
}

export type LifeEventType =
  | "vehicle_purchase"
  | "relocation"
  | "start_business"
  | "education"
  | "marriage"
  | "family_emergency"
  | "home_setup"
  | "career_shift"
  | "temporary_disruption";

export interface LifeEventScenarioInput {
  eventType: LifeEventType;
  title: string;
  upfrontCostPaise: Paise;
  ongoingMonthlyChangePaise: Paise;
  incomeDeltaPct: number;
  horizonMonths: number;
  useHypotheticalCreditPct: number;
  loanAnnualInterestBps: number;
}

export interface LifeEventScenarioResult {
  savingsNeededUpfrontPaise: Paise;
  hypotheticalLoanPaise: Paise;
  estimatedMonthlyInstallmentPaise: Paise;
  recommendedPreSaveMonths: number;
  postEventMinimumBufferPaise: Paise;
  stressLevel: "sustainable" | "caution" | "high_stress";
  guidance: string;
}

export interface TravelPlanInput {
  destinationLabel: string;
  travelersCount: number;
  monthsUntilTrip: number;
  travelTicketPaise: Paise;
  accommodationPaise: Paise;
  transportLocalPaise: Paise;
  foodPaise: Paise;
  activitiesPaise: Paise;
  emergencyReservePct: number;
}

export interface TravelPlanResult {
  baseTripCostPaise: Paise;
  emergencyBufferPaise: Paise;
  totalRequiredPaise: Paise;
  requiredMonthlySavingsPaise: Paise;
  surplusImpactPct: number;
  feasibleWithinMonthlySurplus: boolean;
  notes: string[];
}

export type SupportedIndiaTaxFY = "FY_2024_25" | "FY_2025_26";
export type IndiaTaxRegime = "new" | "old";

export interface TaxCalculationInput {
  financialYear: SupportedIndiaTaxFY;
  regime: IndiaTaxRegime;
  grossAnnualIncomePaise: Paise;
  allowableBusinessExpensesPaise: Paise;
  isSalariedForStandardDeduction: boolean;
  section80CPaise: Paise;
  section80DPaise: Paise;
}

export interface TaxSlabBreakdownRow {
  slabLabel: string;
  ratePct: number;
  taxableSlicePaise: Paise;
  taxPaise: Paise;
}

export interface TaxCalculationResult {
  financialYear: SupportedIndiaTaxFY;
  regime: IndiaTaxRegime;
  ruleVersionLabel: string;
  netTaxableIncomePaise: Paise;
  deductionsAppliedPaise: Paise;
  slabTaxPaise: Paise;
  section87ARebatePaise: Paise;
  healthAndEducationCessPaise: Paise;
  totalEstimatedTaxPaise: Paise;
  effectiveRatePct: number;
  breakdown: TaxSlabBreakdownRow[];
  disclaimer: string;
}

export interface WrappedReviewSummary {
  period: "monthly" | "annual";
  periodLabel: string;
  totalIncomePaise: Paise;
  totalExpensesPaise: Paise;
  netSavingsPaise: Paise;
  topExpenseCategory: string;
  topExpenseAmountPaise: Paise;
  completedGoalsCount: number;
  volatilityLabel: string;
  resilienceDeltaNote: string;
  milestones: string[];
}

export type CalculatorKind =
  | "emi"
  | "simple_interest"
  | "compound_interest"
  | "affordability"
  | "savings_goal"
  | "emergency_fund"
  | "inflation"
  | "business_profit"
  | "income_variability"
  | "break_even"
  | "debt_comparison";

export interface LearnLesson {
  id: string;
  topic:
    | "budgeting"
    | "emergency"
    | "interest"
    | "emi"
    | "volatility"
    | "cash_flow"
    | "obligations"
    | "debt_management"
    | "privacy"
    | "fraud"
    | "resilience";
  title: Record<SupportedLanguage, string>;
  summary: Record<SupportedLanguage, string>;
  example: Record<SupportedLanguage, string>;
  quizQuestion: Record<SupportedLanguage, string>;
  quizOptions: Record<SupportedLanguage, string[]>;
  correctIndex: number;
  badgeTitle: string;
}

export interface FlexiAutopilotSuggestion {
  budgets: BudgetPlan[];
  weeklyConservativeCeilingPaise: Paise;
  monthlyConservativeCeilingPaise: Paise;
  essentialProtectedFloorPaise: Paise;
}
