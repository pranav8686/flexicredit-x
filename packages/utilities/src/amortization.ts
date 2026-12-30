import type { Paise, RepaymentFrequency } from "@flexicredit/shared-types";

export function periodsPerYearForFrequency(frequency: RepaymentFrequency): number {
  switch (frequency) {
    case "weekly":
      return 52;
    case "fortnightly":
      return 26;
    case "payout_aligned":
      return 26;
    case "monthly":
    default:
      return 12;
  }
}

export function totalInstallmentsForDuration(durationMonths: number, frequency: RepaymentFrequency): number {
  if (durationMonths <= 0) return 0;
  switch (frequency) {
    case "weekly":
      return Math.max(1, Math.round((durationMonths / 12) * 52));
    case "fortnightly":
    case "payout_aligned":
      return Math.max(1, Math.round((durationMonths / 12) * 26));
    case "monthly":
    default:
      return Math.max(1, Math.round(durationMonths));
  }
}

/**
 * Standard level-payment amortization installment in integer paise.
 * Safely handles zero-interest loans and invalid durations.
 */
export function calculatePeriodicInstallmentPaise(
  principalPaise: Paise,
  annualInterestBps: number,
  installmentCount: number,
  frequency: RepaymentFrequency,
): Paise {
  if (principalPaise <= 0 || installmentCount <= 0) return 0;
  if (annualInterestBps <= 0) {
    return Math.ceil(principalPaise / installmentCount);
  }
  const periodsPerYear = periodsPerYearForFrequency(frequency);
  const r = annualInterestBps / 10_000 / periodsPerYear;
  const factor = Math.pow(1 + r, installmentCount);
  const rawPayment = (principalPaise * r * factor) / (factor - 1);
  return Math.ceil(rawPayment);
}

/**
 * Invert installment capacity into hypothetical loan principal using integer paise math.
 */
export function calculateAffordablePrincipalPaise(
  installmentPaise: Paise,
  annualInterestBps: number,
  installmentCount: number,
  frequency: RepaymentFrequency,
): Paise {
  if (installmentPaise <= 0 || installmentCount <= 0) return 0;
  if (annualInterestBps <= 0) {
    return Math.round(installmentPaise * installmentCount);
  }
  const periodsPerYear = periodsPerYearForFrequency(frequency);
  const r = annualInterestBps / 10_000 / periodsPerYear;
  const pv = installmentPaise * ((1 - Math.pow(1 + r, -installmentCount)) / r);
  return Math.max(0, Math.floor(pv));
}

export interface AmortizationScheduleRow {
  installmentNumber: number;
  paymentPaise: Paise;
  principalComponentPaise: Paise;
  interestComponentPaise: Paise;
  remainingPrincipalPaise: Paise;
}

/**
 * Generates an exact amortizing schedule where the final installment clears remaining balance cleanly
 * (no orphan residual principal and no unsupported negative amortization).
 */
export function buildAmortizationSchedule(
  principalPaise: Paise,
  annualInterestBps: number,
  installmentCount: number,
  frequency: RepaymentFrequency,
): {
  rows: AmortizationScheduleRow[];
  nominalInstallmentPaise: Paise;
  totalInterestPaise: Paise;
  totalRepaymentPaise: Paise;
} {
  if (principalPaise <= 0 || installmentCount <= 0) {
    return { rows: [], nominalInstallmentPaise: 0, totalInterestPaise: 0, totalRepaymentPaise: 0 };
  }

  const nominalInstallmentPaise = calculatePeriodicInstallmentPaise(
    principalPaise,
    annualInterestBps,
    installmentCount,
    frequency,
  );
  const periodsPerYear = periodsPerYearForFrequency(frequency);
  const r = Math.max(0, annualInterestBps) / 10_000 / periodsPerYear;

  const rows: AmortizationScheduleRow[] = [];
  let remaining = principalPaise;
  let totalInterestPaise = 0;
  let totalRepaymentPaise = 0;

  for (let i = 1; i <= installmentCount; i++) {
    const interest = Math.round(remaining * r);
    let principalPart = nominalInstallmentPaise - interest;
    let payment = nominalInstallmentPaise;

    // On final installment or when remaining principal is small, settle exact balance
    if (i === installmentCount || principalPart >= remaining) {
      principalPart = remaining;
      payment = principalPart + interest;
    }

    // Guard against negative amortization
    if (principalPart < 0) {
      principalPart = 0;
      payment = interest;
    }

    remaining = Math.max(0, remaining - principalPart);
    totalInterestPaise += interest;
    totalRepaymentPaise += payment;

    rows.push({
      installmentNumber: i,
      paymentPaise: payment,
      principalComponentPaise: principalPart,
      interestComponentPaise: interest,
      remainingPrincipalPaise: remaining,
    });

    if (remaining === 0) break;
  }

  return { rows, nominalInstallmentPaise, totalInterestPaise, totalRepaymentPaise };
}
