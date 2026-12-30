"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Briefcase,
  Calendar,
  Check,
  Download,
  FileUp,
  Layers,
  Pencil,
  Plus,
  Repeat,
  RotateCcw,
  ScanLine,
  Search,
  Trash2,
  X,
} from "lucide-react";
import type { ExpenseCategory, ExpenseNature, IncomeSourceType } from "@flexicredit/shared-types";
import { containsSensitiveCredentialPattern } from "@flexicredit/validation";
import { formatINR, getTodayIST, rupeesToPaise } from "@flexicredit/utilities";
import { useFlexiStore } from "@/context/FlexiStoreContext";
import { AppShell } from "@/components/AppShell";

export default function ActivityPage() {
  const {
    state,
    forecast30,
    workspaceScope,
    setWorkspaceScope,
    businessSummary,
    subscriptionSummary,
    addBusinessInvoice,
    updateBusinessInvoiceStatus,
    confirmSubscription,
    ignoreSubscription,
    addVaultDocument,
    addIncome,
    updateIncome,
    deleteIncome,
    addExpense,
    deleteExpense,
    undoLastDelete,
    hasUndoableDelete,
  } = useFlexiStore();

  const [tab, setTab] = useState<
    "all" | "income" | "expenses" | "business" | "subscriptions" | "lens" | "calendar"
  >("all");
  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [hypoCancelledSubs, setHypoCancelledSubs] = useState<string[]>([]);

  // Synthetic invoice form state
  const [invClient, setInvClient] = useState("Metro Courier Hub");
  const [invDesc, setInvDesc] = useState("Route batch delivery payout");
  const [invAmountRupees, setInvAmountRupees] = useState(3800);

  // Flexi Lens preview image / file info
  const [lensFileName, setLensFileName] = useState<string | null>(null);
  const [lensImageUrl, setLensImageUrl] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const t = params.get("tab");
    if (
      t === "business" ||
      t === "subscriptions" ||
      t === "lens" ||
      t === "calendar" ||
      t === "income" ||
      t === "expenses"
    ) {
      setTab(t);
    } else if (t === "import") {
      setTab("lens");
    }
    const addParam = params.get("add");
    if (addParam === "income" || addParam === "expense") {
      setTxKind(addParam);
      setModalOpen(true);
    }
  }, []);

  // Unified Add Modal State
  const [txKind, setTxKind] = useState<"income" | "expense">("income");
  const [date, setDate] = useState(getTodayIST());
  const [amountRupees, setAmountRupees] = useState(2500);
  const [sourceName, setSourceName] = useState("SwiftBox Delivery");
  const [sourceType, setSourceType] = useState<IncomeSourceType>("delivery_payout");
  const [expCategory, setExpCategory] = useState<ExpenseCategory>("groceries");
  const [expNature, setExpNature] = useState<ExpenseNature>("essential");
  const [description, setDescription] = useState("");
  const [isRecurring, setIsRecurring] = useState(false);
  const [isTransfer, setIsTransfer] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  // CSV Import
  const [importRows, setImportRows] = useState<
    Array<{ date: string; kind: "income" | "expense"; amountRupees: number; label: string; duplicate: boolean }>
  >([]);
  const [importError, setImportError] = useState<string | null>(null);

  const uniqueSources = useMemo(
    () => Array.from(new Set(state.incomes.map((i) => i.sourceName))),
    [state.incomes],
  );

  const combinedRows = useMemo(() => {
    const inc = state.incomes
      .filter((i) => !i.deleted)
      .filter((i) => {
        if (workspaceScope === "combined") return true;
        const sc = i.workspaceScope ?? (i.sourceType === "other_synthetic" ? "personal" : "business");
        return sc === workspaceScope;
      })
      .filter((i) => sourceFilter === "all" || i.sourceName === sourceFilter)
      .map((i) => ({
        id: i.id,
        kind: "income" as const,
        date: i.date,
        label: i.sourceName,
        sub: i.sourceType.replace(/_/g, " "),
        description: i.description,
        amountPaise: i.amountPaise,
        isRecurring: i.isRecurring,
      }));

    const exp = state.expenses
      .filter((e) => !e.deleted)
      .filter((e) => {
        if (workspaceScope === "combined") return true;
        const sc =
          e.workspaceScope ??
          (e.nature === "business_cost" || e.category === "fuel" || e.category === "business_cost"
            ? "business"
            : "personal");
        return sc === workspaceScope;
      })
      .map((e) => ({
        id: e.id,
        kind: "expense" as const,
        date: e.date,
        label: e.category.replace(/_/g, " "),
        sub: e.nature.replace(/_/g, " "),
        description: e.description,
        amountPaise: e.amountPaise,
        isRecurring: e.isRecurring,
      }));

    const pool = tab === "income" ? inc : tab === "expenses" ? exp : [...inc, ...exp];
    return pool
      .filter((r) => {
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return (
          r.label.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          r.date.includes(q)
        );
      })
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [state.incomes, state.expenses, tab, search, sourceFilter, workspaceScope]);

  // Group transactions by date
  const groupedByDate = useMemo(() => {
    const groups = new Map<string, typeof combinedRows>();
    for (const row of combinedRows.slice(0, 120)) {
      const list = groups.get(row.date) ?? [];
      list.push(row);
      groups.set(row.date, list);
    }
    return [...groups.entries()];
  }, [combinedRows]);

  async function handleSaveTransaction(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (amountRupees <= 0) {
      setFormError("Amount must be greater than ₹0.");
      return;
    }
    if (containsSensitiveCredentialPattern(description) || containsSensitiveCredentialPattern(sourceName)) {
      setFormError("Never enter Aadhaar, PAN, UPI PINs, or payment credentials.");
      return;
    }

    if (editingId && txKind === "income") {
      await updateIncome(editingId, {
        date,
        amountPaise: rupeesToPaise(amountRupees),
        sourceName: sourceName.trim() || "Income",
        description: description.trim() || "Updated entry",
      });
    } else if (txKind === "income") {
      await addIncome({
        date,
        amountPaise: rupeesToPaise(amountRupees),
        sourceType,
        sourceName: sourceName.trim() || "Income",
        description: description.trim() || "Recorded synthetic income",
        isRecurring,
        isReimbursementOrTransfer: isTransfer,
        classifierConfidence: 1,
      });
    } else {
      await addExpense({
        date,
        amountPaise: rupeesToPaise(amountRupees),
        category: expCategory,
        nature: expNature,
        description: description.trim() || "Recorded synthetic expense",
        isRecurring,
        classifierConfidence: 1,
      });
    }
    setEditingId(null);
    setModalOpen(false);
  }

  function handleExportCsv() {
    const rows = [
      "date,kind,source_or_category,amount_inr,recurring,description",
      ...state.incomes.map((i) => `${i.date},income,${i.sourceName},${(i.amountPaise / 100).toFixed(2)},${i.isRecurring},"${i.description}"`),
      ...state.expenses.map((e) => `${e.date},expense,${e.category},${(e.amountPaise / 100).toFixed(2)},${e.isRecurring},"${e.description}"`),
    ];
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `flexicredit-activity-${state.profile.uid}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function parseLensImport(raw: string, ext: "csv" | "json") {
    setImportError(null);
    if (containsSensitiveCredentialPattern(raw)) {
      setImportError("Rejected: file contains credential/ID patterns. Use synthetic files only.");
      return;
    }
    const parsed: typeof importRows = [];
    if (ext === "json") {
      try {
        const data = JSON.parse(raw) as Array<{
          date?: string;
          kind?: string;
          amountRupees?: number;
          amount?: number;
          label?: string;
          description?: string;
        }>;
        if (Array.isArray(data)) {
          for (const item of data.slice(0, 100)) {
            const amt = Number(item.amountRupees ?? item.amount ?? 0);
            const d = item.date ?? getTodayIST();
            if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !Number.isFinite(amt) || amt <= 0) continue;
            const kind = item.kind === "expense" ? "expense" : "income";
            parsed.push({
              date: d,
              kind,
              amountRupees: amt,
              label: item.label || item.description || "JSON entry",
              duplicate: false,
            });
          }
        }
      } catch {
        setImportError("Could not parse JSON array.");
        return;
      }
    } else {
      for (const line of raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 100)) {
        if (line.toLowerCase().startsWith("date,")) continue;
        const [d, k, amtStr, lbl] = line.split(",").map((p) => p.trim());
        const amt = Number(amtStr);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(d ?? "") || !Number.isFinite(amt) || amt <= 0) continue;
        const kind = k === "expense" ? "expense" : "income";
        const duplicate =
          kind === "income"
            ? state.incomes.some((i) => i.date === d && i.amountPaise === rupeesToPaise(amt))
            : state.expenses.some((e) => e.date === d && e.amountPaise === rupeesToPaise(amt));
        parsed.push({ date: d!, kind, amountRupees: amt, label: lbl || "Imported item", duplicate });
      }
    }
    if (parsed.length === 0) {
      setImportError("No valid synthetic rows detected. Expected CSV (`YYYY-MM-DD,income|expense,amount,description`) or JSON array.");
    }
    setImportRows(parsed);
  }

  return (
    <AppShell
      title="Activity"
      contextualAction={{ label: "Add transaction", href: "/activity" }}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-heading text-2xl font-bold text-forest">Activity & Calendar</h1>
            <p className="text-xs text-stone">
              {state.incomes.length} income payouts · {state.expenses.length} expenses & obligations
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasUndoableDelete && (
              <button
                type="button"
                onClick={() => void undoLastDelete()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-jade bg-sage-soft px-3 py-2 text-xs font-semibold text-forest"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Undo delete</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-white px-3 py-2 text-xs font-semibold text-forest hover:bg-ivory"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-4 py-2 text-xs font-semibold text-white hover:bg-forest-hover"
            >
              <Plus className="h-4 w-4" />
              <span>Add transaction</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs & Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap rounded-xl border border-hairline bg-surface p-1 text-xs">
            {(
              [
                ["all", "All"],
                ["income", "Income"],
                ["expenses", "Expenses"],
                ["business", "Business"],
                ["subscriptions", "Subscriptions"],
                ["lens", "Document Lens"],
                ["calendar", "Calendar"],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`rounded-lg px-3 py-1.5 font-semibold ${
                  tab === k ? "bg-forest text-white" : "text-stone hover:text-forest"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {(tab === "all" || tab === "income" || tab === "expenses") && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1 rounded-xl border border-hairline bg-surface p-1 text-xs">
                <Layers className="h-3.5 w-3.5 text-jade ml-1.5" />
                {(["combined", "personal", "business"] as const).map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => setWorkspaceScope(sc)}
                    className={`rounded-lg px-2.5 py-1 font-semibold capitalize ${
                      workspaceScope === sc ? "bg-forest text-white" : "text-stone"
                    }`}
                  >
                    {sc}
                  </button>
                ))}
              </div>
              <select
                aria-label="Filter by income source"
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
                className="rounded-xl border border-hairline bg-surface px-3 py-2 text-xs"
              >
                <option value="all">All sources</option>
                {uniqueSources.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-stone absolute left-3 top-2.5" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search..."
                  className="rounded-xl border border-hairline bg-surface pl-8 pr-3 py-2 text-xs w-44 sm:w-56"
                />
              </div>
            </div>
          )}
        </div>

        {tab === "business" ? (
          <div className="space-y-6">
            <div className="rounded-2xl border border-hairline bg-sage-soft/60 p-4 text-xs text-forest">
              <strong>Flexi Business (Informational):</strong> Separates business revenue, fuel/operating costs, and synthetic receivables from personal household items while automatically excluding internal self-transfers ({formatINR(businessSummary.excludedInternalTransfersPaise)} excluded).
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div className="fc-card p-5 space-y-1">
                <div className="text-stone">Business Revenue</div>
                <div className="font-heading text-xl font-bold text-forest tabular-nums">{formatINR(businessSummary.grossBusinessRevenuePaise)}</div>
                <div className="text-[11px] text-stone">Margin: {businessSummary.profitMarginPct}%</div>
              </div>
              <div className="fc-card p-5 space-y-1">
                <div className="text-stone">Operating Costs (Fuel & Gear)</div>
                <div className="font-heading text-xl font-bold text-ink tabular-nums">{formatINR(businessSummary.operatingExpensesPaise)}</div>
                <div className="text-[11px] text-stone">Fuel: {formatINR(businessSummary.fuelAndTransportPaise)} · Equipment: {formatINR(businessSummary.equipmentCostsPaise)}</div>
              </div>
              <div className="fc-card p-5 space-y-1">
                <div className="text-stone">Net Operating Cash Surplus</div>
                <div className="font-heading text-xl font-bold text-[#1F6445] tabular-nums">{formatINR(businessSummary.netOperatingProfitPaise)}</div>
                <div className="text-[11px] text-stone">Reserve target: {formatINR(businessSummary.businessEmergencyReserveTargetPaise)}</div>
              </div>
              <div className="fc-card p-5 space-y-1">
                <div className="text-stone">Outstanding Synthetic Receivables</div>
                <div className="font-heading text-xl font-bold text-jade tabular-nums">{formatINR(businessSummary.outstandingReceivablesPaise)}</div>
                <div className="text-[11px] text-[#9B3434]">Overdue: {formatINR(businessSummary.overdueReceivablesPaise)}</div>
              </div>
            </div>

            <div className="grid lg:grid-cols-12 gap-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (invAmountRupees <= 0) return;
                  await addBusinessInvoice({
                    invoiceNumber: `SYN-${Math.floor(1000 + Math.random() * 9000)}`,
                    clientName: invClient.trim() || "Client",
                    description: invDesc.trim() || "Service delivery",
                    amountPaise: rupeesToPaise(invAmountRupees),
                    issuedDate: getTodayIST(),
                    dueDate: getTodayIST(),
                    status: "sent",
                    sourceType: "freelance_payment",
                  });
                }}
                className="lg:col-span-5 fc-card p-5 space-y-3 text-xs"
              >
                <h2 className="text-sm font-bold text-forest flex items-center gap-2">
                  <Briefcase className="h-4 w-4 text-jade" />
                  <span>Create Synthetic Invoice</span>
                </h2>
                <div>
                  <label className="block font-semibold text-forest mb-1">Client / Platform Label</label>
                  <input value={invClient} onChange={(e) => setInvClient(e.target.value)} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-forest mb-1">Description</label>
                    <input value={invDesc} onChange={(e) => setInvDesc(e.target.value)} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2" />
                  </div>
                  <div>
                    <label className="block font-semibold text-forest mb-1">Amount (₹)</label>
                    <input type="number" min={1} value={invAmountRupees} onChange={(e) => setInvAmountRupees(Number(e.target.value))} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2 tabular-nums" />
                  </div>
                </div>
                <button type="submit" className="w-full rounded-xl bg-forest py-2.5 font-semibold text-white">
                  Add Synthetic Receivable
                </button>
              </form>

              <div className="lg:col-span-7 fc-card p-5 space-y-3 text-xs">
                <h2 className="text-sm font-bold text-forest">Synthetic Invoices & Expected Settlements</h2>
                {state.businessInvoices.length === 0 ? (
                  <p className="text-stone">No synthetic invoices created yet.</p>
                ) : (
                  <div className="space-y-2">
                    {state.businessInvoices.map((inv) => (
                      <div key={inv.id} className="fc-card-subtle p-3.5 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="font-bold text-forest">{inv.invoiceNumber} · {inv.clientName}</div>
                          <div className="text-stone">{inv.description} · Due {inv.dueDate}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold tabular-nums">{formatINR(inv.amountPaise)}</span>
                          <select
                            aria-label={`Status for ${inv.invoiceNumber}`}
                            value={inv.status}
                            onChange={(e) => void updateBusinessInvoiceStatus(inv.id, e.target.value as typeof inv.status)}
                            className="rounded-lg border border-hairline bg-surface px-2 py-1 font-semibold"
                          >
                            <option value="draft">Draft</option>
                            <option value="sent">Sent</option>
                            <option value="paid">Paid</option>
                            <option value="overdue">Overdue</option>
                          </select>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : tab === "subscriptions" ? (
          <div className="space-y-5">
            <div className="grid sm:grid-cols-3 gap-4 text-xs">
              <div className="fc-card p-5">
                <div className="text-stone">Detected Monthly Recurring</div>
                <div className="font-heading text-2xl font-bold text-forest tabular-nums">{formatINR(subscriptionSummary.totalMonthlyRecurringPaise)}</div>
              </div>
              <div className="fc-card p-5">
                <div className="text-stone">Annualized Commitment</div>
                <div className="font-heading text-2xl font-bold text-ink tabular-nums">{formatINR(subscriptionSummary.totalAnnualizedPaise)}</div>
              </div>
              <div className="fc-card p-5">
                <div className="text-stone">Hypothetical Cancel Savings / Yr</div>
                <div className="font-heading text-2xl font-bold text-[#1F6445] tabular-nums">
                  {formatINR(
                    subscriptionSummary.subscriptions
                      .filter((s) => hypoCancelledSubs.includes(s.id))
                      .reduce((sum, s) => sum + s.annualizedCostPaise, 0),
                  )}
                </div>
              </div>
            </div>

            <div className="fc-card p-5 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-forest flex items-center gap-2">
                  <Repeat className="h-4 w-4 text-jade" />
                  <span>Flexi Subscriptions — Recurring Expense Detection</span>
                </h2>
                <span className="text-stone">Planning simulation only — never modifies external subscriptions</span>
              </div>

              {subscriptionSummary.subscriptions.length === 0 ? (
                <p className="text-stone">Mark recurring expenses in your ledger (or record repeated items across dates) to inspect subscription patterns.</p>
              ) : (
                <div className="space-y-2.5">
                  {subscriptionSummary.subscriptions.map((sub) => {
                    const simulatedRemoved = hypoCancelledSubs.includes(sub.id);
                    return (
                      <div key={sub.id} className="fc-card-subtle p-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-0.5">
                          <div className="font-bold text-forest flex items-center gap-2">
                            <span className={simulatedRemoved ? "line-through text-stone" : ""}>{sub.name}</span>
                            <span className="rounded bg-surface px-2 py-0.5 text-[10px] border border-hairline uppercase">{sub.cadence}</span>
                            {sub.priceChangePct !== 0 && (
                              <span className="rounded bg-[#FDF3DF] text-[#8C5900] px-2 py-0.5 text-[10px] font-semibold">
                                {sub.priceChangePct > 0 ? `+${sub.priceChangePct}%` : `${sub.priceChangePct}%`} vs prior
                              </span>
                            )}
                            {sub.possibleDuplicateOf && (
                              <span className="rounded bg-[#FCEBEB] text-[#9B3434] px-2 py-0.5 text-[10px] font-semibold">
                                Overlaps with {sub.possibleDuplicateOf}
                              </span>
                            )}
                          </div>
                          <div className="text-stone">
                            Avg {formatINR(sub.averageAmountPaise)} · Annualized {formatINR(sub.annualizedCostPaise)} · Next est. {sub.nextExpectedDate}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setHypoCancelledSubs((prev) =>
                                prev.includes(sub.id) ? prev.filter((x) => x !== sub.id) : [...prev, sub.id],
                              )
                            }
                            className={`rounded-lg px-2.5 py-1.5 font-semibold border ${
                              simulatedRemoved ? "bg-forest text-white border-forest" : "bg-surface text-forest border-hairline"
                            }`}
                          >
                            {simulatedRemoved ? "Include back" : "Simulate removal"}
                          </button>
                          {!sub.confirmedByUser && (
                            <button
                              type="button"
                              onClick={() => confirmSubscription(sub.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-surface px-2.5 py-1.5 font-semibold text-jade"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>Confirm</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => ignoreSubscription(sub.id)}
                            className="rounded-lg px-2 py-1.5 text-stone hover:text-[#9B3434]"
                          >
                            Dismiss
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : tab === "calendar" ? (
          <div className="fc-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-forest flex items-center gap-2">
                <Calendar className="h-4 w-4 text-jade" />
                <span>Projected 14-Day Financial Calendar (vs Recorded Ledger)</span>
              </h2>
              <span className="text-[11px] text-stone">Projected entries are clearly marked</span>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              {forecast30.points.slice(0, 12).map((pt) => (
                <div key={pt.date} className="fc-card-subtle p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-forest">{pt.date}</span>
                    <span className="rounded bg-surface px-2 py-0.5 text-[10px] font-semibold text-jade border border-hairline">
                      Projected
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone">Expected inflow</span>
                    <span className="font-semibold text-[#1F6445] tabular-nums">+{formatINR(pt.expectedIncomePaise)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone">Expected outflow</span>
                    <span className="font-semibold text-ink tabular-nums">-{formatINR(pt.expectedExpensePaise)}</span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-hairline">
                    <span className="text-stone">Est. liquidity</span>
                    <span className="font-bold text-forest tabular-nums">{formatINR(pt.projectedCumulativeLiquidityPaise)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : tab === "lens" ? (
          <div className="fc-card p-6 space-y-4">
            <h2 className="text-sm font-bold text-forest flex items-center gap-2">
              <ScanLine className="h-4 w-4 text-jade" />
              <span>Flexi Lens — Synthetic Document Import & Validation</span>
            </h2>
            <p className="text-xs text-stone">
              Upload synthetic CSV, JSON, synthetic PDF summary, or synthetic receipt image previews. Real Aadhaar, PAN, UPI PINs, and bank passwords are rejected.
            </p>
            <div className="flex flex-wrap gap-3">
              <label className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-xs font-semibold text-white cursor-pointer">
                <FileUp className="h-4 w-4" />
                <span>Select Synthetic File (.csv / .json / .png / .pdf)</span>
                <input
                  type="file"
                  accept=".csv,.json,.pdf,image/png,image/jpeg,text/csv,application/json"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    if (f.size > 4 * 1024 * 1024) {
                      setImportError("File exceeds 4 MB safety limit.");
                      return;
                    }
                    setLensFileName(f.name);
                    if (f.type.startsWith("image/")) {
                      setLensImageUrl(URL.createObjectURL(f));
                      setImportError("Image preview loaded. Automated server OCR requires Cloud Document AI configuration; edit or confirm synthetic CSV/JSON entries cleanly below.");
                    } else if (f.name.endsWith(".json")) {
                      setLensImageUrl(null);
                      parseLensImport(await f.text(), "json");
                    } else if (f.name.endsWith(".csv")) {
                      setLensImageUrl(null);
                      parseLensImport(await f.text(), "csv");
                    } else {
                      setLensImageUrl(null);
                      await addVaultDocument({
                        title: f.name,
                        folder: "statements",
                        tags: ["uploaded-synthetic", "pdf"],
                        createdAtDate: getTodayIST(),
                        summaryText: "Synthetic PDF metadata stored in Flexi Vault (client-side PDF OCR disabled).",
                        format: "pdf",
                      });
                      setImportError(`Cataloged '${f.name}' inside Insights → Flexi Vault. For line-item parsing, upload structured CSV or JSON.`);
                    }
                  }}
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  setLensFileName("sample-statement.csv");
                  setLensImageUrl(null);
                  parseLensImport(
                    `date,kind,amount,description\n${getTodayIST()},income,2400,Sample Weekly Payout\n${getTodayIST()},expense,380,Fuel`,
                    "csv",
                  );
                }}
                className="rounded-xl border border-hairline bg-ivory px-4 py-2.5 text-xs font-semibold text-forest"
              >
                Preview sample statement
              </button>
            </div>
            {lensFileName && (
              <div className="text-xs text-stone">
                Active preview: <strong className="text-forest">{lensFileName}</strong>
              </div>
            )}
            {lensImageUrl && (
              <img
                src={lensImageUrl}
                alt="Uploaded synthetic payment slip preview"
                className="max-h-48 rounded-xl border border-hairline object-contain"
              />
            )}
            {importError && <div className="text-xs text-[#9E3535] bg-[#FCECEC] p-3 rounded-xl">{importError}</div>}
            {importRows.length > 0 && (
              <div className="space-y-3">
                <div className="border border-hairline rounded-xl overflow-hidden text-xs">
                  {importRows.map((r, i) => (
                    <div key={i} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-hairline last:border-b-0">
                      <input
                        aria-label={`Description row ${i + 1}`}
                        value={r.label}
                        onChange={(e) =>
                          setImportRows((rows) =>
                            rows.map((row, idx) => (idx === i ? { ...row, label: e.target.value } : row)),
                          )
                        }
                        className="rounded border border-hairline bg-ivory px-2 py-1 text-xs"
                      />
                      <span className="text-stone">{r.date} · {r.kind}</span>
                      <span className="font-bold tabular-nums">
                        ₹{r.amountRupees} {r.duplicate ? "(Duplicate candidate)" : ""}
                      </span>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    for (const r of importRows) {
                      if (r.kind === "income") {
                        await addIncome({
                          date: r.date,
                          amountPaise: rupeesToPaise(r.amountRupees),
                          sourceType: "delivery_payout",
                          sourceName: r.label,
                          description: "Imported via Flexi Lens",
                          isRecurring: false,
                          isReimbursementOrTransfer: false,
                        });
                      } else {
                        await addExpense({
                          date: r.date,
                          amountPaise: rupeesToPaise(r.amountRupees),
                          category: r.label.toLowerCase().includes("fuel") ? "fuel" : "other",
                          nature: r.label.toLowerCase().includes("fuel") ? "business_cost" : "essential",
                          description: r.label,
                          isRecurring: false,
                        });
                      }
                    }
                    setImportRows([]);
                    setTab("all");
                  }}
                  className="rounded-xl bg-jade px-4 py-2 text-xs font-semibold text-white"
                >
                  Confirm & Save {importRows.length} entries
                </button>
              </div>
            )}
          </div>
        ) : groupedByDate.length === 0 ? (
          <div className="fc-card p-10 text-center space-y-3">
            <p className="text-sm font-semibold text-forest">No matching transactions</p>
            <p className="text-xs text-stone">Add an income payout or expense to start tracking cash flow.</p>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="rounded-xl bg-forest px-4 py-2 text-xs font-semibold text-white"
            >
              Add transaction
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {groupedByDate.map(([day, items]) => (
              <div key={day} className="fc-card overflow-hidden">
                <div className="bg-ivory px-4 py-2 text-xs font-bold text-stone border-b border-hairline font-mono">
                  {day}
                </div>
                <div className="divide-y divide-hairline">
                  {items.map((row) => (
                    <div key={row.id} className="px-4 py-3 flex items-center justify-between gap-3 text-xs hover:bg-ivory/40">
                      <div className="min-w-0">
                        <div className="font-semibold text-ink capitalize flex items-center gap-2">
                          <span className="truncate">{row.label}</span>
                          {row.isRecurring && (
                            <span className="rounded bg-sage-soft px-2 py-0.5 text-[10px] text-forest font-semibold">
                              Recurring
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-stone truncate">
                          {row.sub} {row.description ? `· ${row.description}` : ""}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className={`font-bold tabular-nums ${row.kind === "income" ? "text-[#1B5E42]" : "text-ink"}`}>
                          {row.kind === "income" ? "+" : "-"}
                          {formatINR(row.amountPaise)}
                        </span>
                        {row.kind === "income" && (
                          <button
                            type="button"
                            aria-label="Edit income"
                            onClick={() => {
                              setTxKind("income");
                              setEditingId(row.id);
                              setDate(row.date);
                              setAmountRupees(Math.round(row.amountPaise / 100));
                              setSourceName(row.label);
                              setDescription(row.description);
                              setModalOpen(true);
                            }}
                            className="p-1.5 text-stone hover:text-forest"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label="Delete transaction"
                          onClick={() =>
                            row.kind === "income" ? void deleteIncome(row.id) : void deleteExpense(row.id)
                          }
                          className="p-1.5 text-stone hover:text-[#9E3535]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Unified Add / Edit Transaction Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40" onClick={() => setModalOpen(false)}>
          <div className="w-full max-w-md fc-card p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-lg font-bold text-forest">
                {editingId ? "Edit Income" : "Add Transaction"}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} aria-label="Close"><X className="h-4 w-4" /></button>
            </div>

            {!editingId && (
              <div className="grid grid-cols-2 gap-2 bg-ivory p-1 rounded-xl border border-hairline text-xs">
                {(["income", "expense"] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setTxKind(k)}
                    className={`rounded-lg py-2 font-semibold capitalize ${txKind === k ? "bg-forest text-white" : "text-stone"}`}
                  >
                    {k}
                  </button>
                ))}
              </div>
            )}

            {formError && <div className="text-xs text-[#9E3535] bg-[#FCECEC] p-2.5 rounded-xl">{formError}</div>}

            <form onSubmit={handleSaveTransaction} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-forest mb-1">Date</label>
                  <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2" />
                </div>
                <div>
                  <label className="block font-semibold text-forest mb-1">Amount (₹)</label>
                  <input type="number" required min={1} value={amountRupees} onChange={(e) => setAmountRupees(Number(e.target.value))} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2 font-bold tabular-nums" />
                </div>
              </div>

              {txKind === "income" ? (
                <>
                  <div>
                    <label className="block font-semibold text-forest mb-1">Income Source</label>
                    <input required value={sourceName} onChange={(e) => setSourceName(e.target.value)} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2" />
                  </div>
                  <div>
                    <label className="block font-semibold text-forest mb-1">Type</label>
                    <select value={sourceType} onChange={(e) => setSourceType(e.target.value as IncomeSourceType)} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2">
                      <option value="delivery_payout">Delivery payout</option>
                      <option value="ride_sharing_earning">Ride-sharing earning</option>
                      <option value="daily_wage">Daily wage</option>
                      <option value="freelance_payment">Freelance payment</option>
                      <option value="business_revenue">Business revenue</option>
                      <option value="cash_earning">Cash earning</option>
                    </select>
                  </div>
                  <label className="flex items-center gap-2 text-stone">
                    <input type="checkbox" checked={isTransfer} onChange={(e) => setIsTransfer(e.target.checked)} />
                    <span>Internal transfer / reimbursement</span>
                  </label>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-forest mb-1">Category</label>
                    <select value={expCategory} onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2">
                      <option value="groceries">Groceries</option>
                      <option value="housing">Housing</option>
                      <option value="fuel">Fuel (work)</option>
                      <option value="healthcare">Healthcare</option>
                      <option value="education">Education</option>
                      <option value="existing_emi">Existing EMI</option>
                      <option value="entertainment">Entertainment</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-forest mb-1">Nature</label>
                    <select value={expNature} onChange={(e) => setExpNature(e.target.value as ExpenseNature)} className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2">
                      <option value="essential">Essential</option>
                      <option value="business_cost">Work cost</option>
                      <option value="obligation">Obligation</option>
                      <option value="discretionary">Discretionary</option>
                    </select>
                  </div>
                </div>
              )}

              <div>
                <label className="block font-semibold text-forest mb-1">Notes</label>
                <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional note" className="w-full rounded-xl border border-hairline bg-ivory px-3 py-2" />
              </div>

              <label className="flex items-center gap-2 text-stone">
                <input type="checkbox" checked={isRecurring} onChange={(e) => setIsRecurring(e.target.checked)} />
                <span>Mark as recurring template</span>
              </label>

              <button type="submit" className="w-full min-touch rounded-xl bg-forest text-white font-semibold hover:bg-forest-hover">
                Save transaction
              </button>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
