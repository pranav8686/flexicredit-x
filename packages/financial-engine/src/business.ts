import type {
  BusinessInvoiceRecord,
  BusinessProfitLossSummary,
  ExpenseRecord,
  IncomeRecord,
  Paise,
} from "@flexicredit/shared-types";

const BUSINESS_SOURCE_TYPES = new Set([
  "business_revenue",
  "freelance_payment",
  "delivery_payout",
  "ride_sharing_earning",
  "daily_wage",
  "seasonal_income",
]);

export function inferIncomeScope(record: IncomeRecord): "personal" | "business" {
  if (record.workspaceScope) return record.workspaceScope;
  return BUSINESS_SOURCE_TYPES.has(record.sourceType) ? "business" : "personal";
}

export function inferExpenseScope(record: ExpenseRecord): "personal" | "business" {
  if (record.workspaceScope) return record.workspaceScope;
  if (
    record.nature === "business_cost" ||
    record.category === "business_cost" ||
    record.category === "fuel"
  ) {
    return "business";
  }
  return "personal";
}

/**
 * Computes separated Personal & Business Profit/Loss summary while preventing internal transfers
 * and reimbursements from being counted as business revenue or expense.
 */
export function computeBusinessProfitLoss(
  incomes: readonly IncomeRecord[],
  expenses: readonly ExpenseRecord[],
  invoices: readonly BusinessInvoiceRecord[] = [],
): BusinessProfitLossSummary {
  let grossBusinessRevenuePaise: Paise = 0;
  let personalIncomePaise: Paise = 0;
  let excludedInternalTransfersPaise: Paise = 0;

  for (const inc of incomes) {
    if (inc.deleted) continue;
    if (inc.isReimbursementOrTransfer) {
      excludedInternalTransfersPaise += inc.amountPaise;
      continue;
    }
    if (inferIncomeScope(inc) === "business") {
      grossBusinessRevenuePaise += inc.amountPaise;
    } else {
      personalIncomePaise += inc.amountPaise;
    }
  }

  let operatingExpensesPaise: Paise = 0;
  let fuelAndTransportPaise: Paise = 0;
  let equipmentCostsPaise: Paise = 0;
  let personalExpensesPaise: Paise = 0;

  for (const exp of expenses) {
    if (exp.deleted) continue;
    if (exp.nature === "transfer") {
      excludedInternalTransfersPaise += exp.amountPaise;
      continue;
    }
    if (inferExpenseScope(exp) === "business") {
      operatingExpensesPaise += exp.amountPaise;
      if (exp.category === "fuel" || exp.category === "transportation") {
        fuelAndTransportPaise += exp.amountPaise;
      } else if (exp.category === "business_cost") {
        equipmentCostsPaise += exp.amountPaise;
      }
    } else {
      personalExpensesPaise += exp.amountPaise;
    }
  }

  const netOperatingProfitPaise = grossBusinessRevenuePaise - operatingExpensesPaise;
  const profitMarginPct =
    grossBusinessRevenuePaise > 0
      ? Math.round((netOperatingProfitPaise / grossBusinessRevenuePaise) * 1000) / 10
      : 0;

  let outstandingReceivablesPaise: Paise = 0;
  let overdueReceivablesPaise: Paise = 0;
  for (const inv of invoices) {
    if (inv.status === "sent") {
      outstandingReceivablesPaise += inv.amountPaise;
    } else if (inv.status === "overdue") {
      outstandingReceivablesPaise += inv.amountPaise;
      overdueReceivablesPaise += inv.amountPaise;
    }
  }

  // Target 45 days (~1.5 months) of operating expenses for business continuity reserve
  const businessEmergencyReserveTargetPaise = Math.round(operatingExpensesPaise * 0.5);

  return {
    grossBusinessRevenuePaise,
    operatingExpensesPaise,
    fuelAndTransportPaise,
    equipmentCostsPaise,
    netOperatingProfitPaise,
    profitMarginPct,
    outstandingReceivablesPaise,
    overdueReceivablesPaise,
    excludedInternalTransfersPaise,
    businessEmergencyReserveTargetPaise,
    personalIncomePaise,
    personalExpensesPaise,
  };
}
