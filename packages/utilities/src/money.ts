import type { Paise } from "@flexicredit/shared-types";

export function rupeesToPaise(rupees: number): Paise {
  if (!Number.isFinite(rupees)) return 0;
  return Math.round(rupees * 100);
}

export function paiseToRupees(paise: Paise): number {
  return paise / 100;
}

export function formatINR(paise: Paise, options?: { showDecimals?: boolean; compact?: boolean }): string {
  const showDecimals = options?.showDecimals ?? false;
  const rupees = paise / 100;
  const sign = rupees < 0 ? "-" : "";
  const absRupees = Math.abs(rupees);

  if (options?.compact) {
    if (absRupees >= 10_000_000) {
      return `${sign}₹${(absRupees / 10_000_000).toFixed(2)}Cr`;
    }
    if (absRupees >= 100_000) {
      return `${sign}₹${(absRupees / 100_000).toFixed(2)}L`;
    }
    if (absRupees >= 1_000) {
      return `${sign}₹${(absRupees / 1_000).toFixed(1)}k`;
    }
  }

  return `${sign}${new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(absRupees)}`;
}

export function clampPaise(value: number, min = 0, max = Number.MAX_SAFE_INTEGER): Paise {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}
