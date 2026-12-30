import type { CalendarDate, ExpenseCategory, Paise, SupportedLanguage, SyncMetadata } from "./domain.js";

export type BudgetPeriod = "weekly" | "monthly";
export type BudgetMode = "fixed_user" | "adaptive_conservative";

export interface BudgetPlan extends SyncMetadata {
  id: string;
  uid: string;
  title: string;
  category: ExpenseCategory | "all_essential" | "all_discretionary";
  period: BudgetPeriod;
  mode: BudgetMode;
  limitPaise: Paise;
  suggestedRangeMinPaise?: Paise;
  suggestedRangeMaxPaise?: Paise;
  protectEssentialFloor: boolean;
  notifyAtPct: number; // e.g., 80
  active: boolean;
}

export interface BudgetProgressItem {
  budget: BudgetPlan;
  spentPaise: Paise;
  remainingPaise: Paise;
  utilizationPct: number;
  status: "within_budget" | "approaching_limit" | "exceeded";
}

export type BriefPeriod = "daily" | "weekly" | "monthly";

export interface FlexiBriefSummary {
  period: BriefPeriod;
  windowStart: CalendarDate;
  windowEnd: CalendarDate;
  incomeReceivedPaise: Paise;
  previousWindowIncomePaise: Paise;
  expensesRecordedPaise: Paise;
  previousWindowExpensesPaise: Paise;
  upcomingObligationsPaise: Paise;
  savingsTotalPaise: Paise;
  projectedSafeInstallmentPaise: Paise;
  highlights: string[];
  stressNotice: string | null;
}

export type OtpChannel = "sms" | "whatsapp";

export interface LinkedProviderInfo {
  providerId: "google.com" | "password" | "phone" | "whatsapp_custom" | "apple.com";
  label: string;
  identifier: string | null; // masked email or E.164 phone
  verified: boolean;
  linkedAt?: string;
}

export interface SecurityPreferences {
  localBiometricLockEnabled: boolean;
  pinLockEnabled: boolean;
  inactivityLockMinutes: number;
  hideBalancesByDefault: boolean;
  twoFactorRecommended: boolean;
}

export interface UserFeedbackItem {
  id: string;
  uid: string;
  category: "bug" | "usability" | "calculation_question" | "sync_issue" | "suggestion";
  subject: string;
  message: string;
  status: "submitted" | "reviewed";
  createdAt: string;
}

export interface SavedDigitalTwinScenario {
  id: string;
  name: string;
  createdAt: string;
  levers: Record<string, unknown>;
}

export interface SavedFinancialPlan {
  id: string;
  title: string;
  principalPaise: Paise;
  durationMonths: number;
  annualInterestBps: number;
  frequency: string;
  installmentPaise: Paise;
  createdAt: string;
}

export interface HelpArticle {
  id: string;
  category:
    | "getting_started"
    | "auth_recovery"
    | "income_volatility"
    | "transactions"
    | "financial_planning"
    | "savings_goals"
    | "affordability"
    | "privacy_security"
    | "notifications"
    | "sync_troubleshooting";
  title: string;
  summary: string;
  body: string;
  language: SupportedLanguage;
}
