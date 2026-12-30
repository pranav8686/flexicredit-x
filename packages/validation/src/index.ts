import { z } from "zod";
import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js";

export const calendarDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format");

export const paiseSchema = z
  .number()
  .int("Amount must be integer paise")
  .min(0, "Amount cannot be negative")
  .max(10_000_000_000, "Amount exceeds synthetic simulation bounds");

export const workerCategorySchema = z.enum([
  "delivery_partner",
  "ride_sharing_driver",
  "freelancer",
  "daily_wage_worker",
  "construction_worker",
  "small_business_owner",
  "street_vendor",
  "seasonal_worker",
  "independent_professional",
  "self_employed_worker",
]);

export const incomeSourceTypeSchema = z.enum([
  "delivery_payout",
  "ride_sharing_earning",
  "daily_wage",
  "freelance_payment",
  "business_revenue",
  "incentive",
  "bonus",
  "cash_earning",
  "seasonal_income",
  "other_synthetic",
]);

export const expenseCategorySchema = z.enum([
  "housing",
  "food",
  "groceries",
  "transportation",
  "fuel",
  "healthcare",
  "education",
  "electricity",
  "family_support",
  "insurance",
  "existing_emi",
  "business_cost",
  "entertainment",
  "other",
]);

export const expenseNatureSchema = z.enum([
  "essential",
  "discretionary",
  "business_cost",
  "obligation",
  "transfer",
]);

export const supportedLanguageSchema = z.enum(["en", "hi", "mr"]);

export const interfaceModeSchema = z.enum(["professional", "simple"]);

export const repaymentFrequencySchema = z.enum([
  "weekly",
  "fortnightly",
  "monthly",
  "payout_aligned",
]);

/**
 * Reject accidental entry of real Indian government IDs or banking secrets in text inputs.
 */
const REAL_CREDENTIAL_PATTERN = /\b\d{4}\s?\d{4}\s?\d{4}\b|\b[A-Z]{5}\d{4}[A-Z]\b|upi\s*pin|cvv|mpin/i;

export function safeSyntheticText(minLen = 0, minMsg = "Required") {
  return z
    .string()
    .trim()
    .min(minLen, minMsg)
    .max(240)
    .refine(
      (val) => !REAL_CREDENTIAL_PATTERN.test(val),
      "Do not enter real Aadhaar, PAN, UPI PIN, or payment credentials. Use synthetic descriptions only.",
    );
}

export const safeSyntheticTextSchema = safeSyntheticText(0);

export const incomeInputSchema = z.object({
  date: calendarDateSchema,
  amountPaise: paiseSchema,
  sourceType: incomeSourceTypeSchema,
  sourceName: safeSyntheticText(1, "Source name is required"),
  description: safeSyntheticTextSchema.default(""),
  isRecurring: z.boolean().default(false),
  isReimbursementOrTransfer: z.boolean().default(false),
  confirmedZeroDay: z.boolean().optional(),
});

export const expenseInputSchema = z.object({
  date: calendarDateSchema,
  amountPaise: paiseSchema,
  category: expenseCategorySchema,
  nature: expenseNatureSchema,
  description: safeSyntheticTextSchema.default(""),
  isRecurring: z.boolean().default(false),
});

export const obligationInputSchema = z.object({
  lenderLabel: safeSyntheticText(1, "Obligation label is required"),
  monthlyOrPeriodicAmountPaise: paiseSchema.positive("Installment must be greater than zero"),
  frequency: repaymentFrequencySchema,
  dueDayOfMonthOrWeek: z.number().int().min(1).max(28),
  remainingPrincipalPaise: paiseSchema,
  remainingInstallments: z.number().int().min(1).max(120),
  active: z.boolean().default(true),
});

export const mockConsentInputSchema = z.object({
  institutionId: z.string().min(1),
  institutionName: z.string().min(1),
  accountMaskedNumbers: z.array(z.string().min(4)).min(1),
  dataScopes: z
    .array(z.enum(["income_payouts", "expense_transactions", "balances", "recurring_obligations"]))
    .min(1),
  purpose: safeSyntheticText(5, "Purpose must be at least 5 characters"),
  dateRangeStart: calendarDateSchema,
  dateRangeEnd: calendarDateSchema,
  expiryDays: z.number().int().min(1).max(365),
});

export const onboardingInputSchema = z.object({
  displayName: safeSyntheticText(2, "Display name must be at least 2 characters"),
  workerCategory: workerCategorySchema,
  incomeFrequency: z.enum(["daily", "weekly", "biweekly", "monthly", "irregular"]),
  preferredLanguage: supportedLanguageSchema,
  currentLiquidBalancePaise: paiseSchema,
  emergencyFundBalancePaise: paiseSchema,
  monthlyEssentialBaselinePaise: paiseSchema,
  monthlyObligationBaselinePaise: paiseSchema,
});

export const aiCopilotProposalSchema = z.object({
  summary: z.string().min(1).max(2000),
  keyTakeaways: z.array(z.string().max(300)).max(6),
  proposedScenarioAction: z
    .object({
      actionType: z.enum(["run_stress_scenario", "open_optimizer", "open_twin", "none"]),
      label: z.string().max(120),
      incomeMultiplier: z.number().min(0.2).max(2.0).optional(),
      missedWorkingDaysPerMonth: z.number().int().min(0).max(25).optional(),
      emergencyShockPaise: z.number().int().min(0).max(100_000_000).optional(),
    })
    .optional(),
  language: supportedLanguageSchema,
  disclaimer: z.string(),
});

export function containsSensitiveCredentialPattern(text: string): boolean {
  return REAL_CREDENTIAL_PATTERN.test(text);
}

export interface NormalizedPhoneResult {
  valid: boolean;
  e164: string | null;
  country: string | null;
  nationalNumber: string | null;
  error?: string;
}

export function normalizeAndValidatePhone(
  rawInput: string,
  defaultCountry: CountryCode = "IN",
): NormalizedPhoneResult {
  const cleaned = rawInput.trim();
  if (!cleaned) {
    return { valid: false, e164: null, country: null, nationalNumber: null, error: "Phone number is required." };
  }
  const parsed = parsePhoneNumberFromString(cleaned, defaultCountry);
  if (!parsed || !parsed.isValid()) {
    return {
      valid: false,
      e164: null,
      country: null,
      nationalNumber: null,
      error: "Enter a valid mobile number with country code (default +91).",
    };
  }
  return {
    valid: true,
    e164: parsed.number,
    country: parsed.country ?? defaultCountry,
    nationalNumber: parsed.nationalNumber,
  };
}

export const budgetInputSchema = z.object({
  title: safeSyntheticText(2, "Budget title is required"),
  category: z.union([expenseCategorySchema, z.enum(["all_essential", "all_discretionary"])]),
  period: z.enum(["weekly", "monthly"]),
  mode: z.enum(["fixed_user", "adaptive_conservative"]),
  limitPaise: paiseSchema.positive("Budget limit must be positive"),
  protectEssentialFloor: z.boolean().default(true),
  notifyAtPct: z.number().int().min(50).max(100).default(80),
});

export const feedbackInputSchema = z.object({
  category: z.enum(["bug", "usability", "calculation_question", "sync_issue", "suggestion"]),
  subject: safeSyntheticText(3, "Subject is required"),
  message: safeSyntheticText(8, "Please provide a brief description"),
});

export const whatsAppOtpRequestSchema = z.object({
  phoneE164: z.string().regex(/^\+[1-9]\d{6,14}$/, "Phone must be valid E.164 format"),
  consentAccepted: z.literal(true),
});

export const whatsAppOtpVerifySchema = z.object({
  phoneE164: z.string().regex(/^\+[1-9]\d{6,14}$/),
  code: z.string().regex(/^\d{6}$/, "Enter the 6-digit verification code"),
});
