import type { CalendarDate, ExpenseRecord, SubscriptionPattern } from "@flexicredit/shared-types";
import { addDaysCalendar } from "@flexicredit/utilities";

function normalizeMerchantKey(description: string, category: string): string {
  const cleaned = description
    .toLowerCase()
    .replace(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|20\d{2}|#\d+)\b/gi, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  return `${category}:${cleaned || category}`;
}

/**
 * Detects recurring expenses and subscription patterns from synthetic transaction history,
 * tracks price shifts, annualized cost, potential category duplicates, and hypothetical cancel savings.
 */
export function detectRecurringSubscriptions(
  expenses: readonly ExpenseRecord[],
  confirmedKeys: readonly string[] = [],
  ignoredKeys: readonly string[] = [],
): {
  subscriptions: SubscriptionPattern[];
  totalMonthlyRecurringPaise: number;
  totalAnnualizedPaise: number;
} {
  const active = expenses.filter((e) => !e.deleted && e.nature !== "transfer");
  const groups = new Map<string, ExpenseRecord[]>();

  for (const exp of active) {
    const key = normalizeMerchantKey(exp.description, exp.category);
    if (ignoredKeys.includes(key)) continue;
    const arr = groups.get(key) ?? [];
    arr.push(exp);
    groups.set(key, arr);
  }

  const patterns: SubscriptionPattern[] = [];
  const categorySeen = new Map<string, string>();

  for (const [key, list] of groups.entries()) {
    const sorted = [...list].sort((a, b) => (a.date < b.date ? -1 : 1));
    const hasRecurringFlag = sorted.some((item) => item.isRecurring);
    const hasConfirmed = confirmedKeys.includes(key);
    if (sorted.length < 2 && !hasRecurringFlag && !hasConfirmed) {
      continue;
    }

  const first = sorted[0];
    const latest = sorted[sorted.length - 1];
    const prev = sorted.length >= 2 ? sorted[sorted.length - 2] : latest;
    if (!first || !latest || !prev) continue;

    let cadence: "weekly" | "monthly" = "monthly";
    if (sorted.length >= 2) {
      const firstDate = Date.parse(first.date);
      const lastDate = Date.parse(latest.date);
      const avgGapDays = (lastDate - firstDate) / (1000 * 60 * 60 * 24) / Math.max(1, sorted.length - 1);
      if (avgGapDays > 0 && avgGapDays <= 11) {
        cadence = "weekly";
      }
    }

    const total = sorted.reduce((acc, row) => acc + row.amountPaise, 0);
    const averageAmountPaise = Math.round(total / Math.max(1, sorted.length));
    const annualizedCostPaise = cadence === "weekly" ? averageAmountPaise * 52 : averageAmountPaise * 12;

    const priceChangePct =
      prev.amountPaise > 0
        ? Math.round(((latest.amountPaise - prev.amountPaise) / prev.amountPaise) * 1000) / 10
        : 0;

    const nextExpectedDate: CalendarDate = addDaysCalendar(
      latest.date,
      cadence === "weekly" ? 7 : 30,
    );

    const priorInCat = categorySeen.get(latest.category);
    if (!priorInCat) {
      categorySeen.set(latest.category, latest.description);
    }

    patterns.push({
      id: key,
      name: latest.description || latest.category.replace(/_/g, " "),
      category: latest.category,
      cadence,
      averageAmountPaise,
      annualizedCostPaise,
      lastChargedDate: latest.date,
      nextExpectedDate,
      priceChangePct,
      possibleDuplicateOf: priorInCat && priorInCat !== latest.description ? priorInCat : undefined,
      confirmedByUser: hasRecurringFlag || hasConfirmed,
      occurrences: sorted.length,
    });
  }

  patterns.sort((a, b) => b.annualizedCostPaise - a.annualizedCostPaise);
  const totalAnnualizedPaise = patterns.reduce((acc, s) => acc + s.annualizedCostPaise, 0);
  const totalMonthlyRecurringPaise = Math.round(totalAnnualizedPaise / 12);

  return {
    subscriptions: patterns,
    totalMonthlyRecurringPaise,
    totalAnnualizedPaise,
  };
}
