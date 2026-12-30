"use client";

import React from "react";
import { Download, FileCheck2, FileText, Printer } from "lucide-react";
import { jsPDF } from "jspdf";
import { formatINR } from "@flexicredit/utilities";
import { useFlexiStore } from "@/context/FlexiStoreContext";
import { AppShell } from "@/components/AppShell";

export default function FinancialReportsPage() {
  const { state, assessment } = useFlexiStore();

  function downloadPdfReport() {
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    let y = 48;
    const left = 44;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(48, 37, 31);
    doc.text("FlexiCredit — Flexi Passport & Cash-Flow Profile", left, y);
    y += 18;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(116, 107, 101);
    doc.text(
      `Passport ID: ${assessment.assessmentId} | Policy: ${assessment.policyVersion} | Engine: ${assessment.engineVersion} | Data completeness: ${assessment.dataQuality.completenessPct}%`,
      left,
      y,
    );
    y += 14;
    doc.text(`Generated: ${assessment.computedAt}`, left, y);
    y += 22;

    doc.setFillColor(245, 239, 231);
    doc.rect(left, y, 507, 44, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(48, 37, 31);
    doc.text("NOT AN OFFICIAL CREDIT BUREAU OR LENDER DOCUMENT:", left + 10, y + 15);
    doc.setFont("helvetica", "normal");
    doc.text(doc.splitTextToSize(assessment.disclaimer, 485), left + 10, y + 28);
    y += 62;

    const rows: Array<[string, string]> = [
      ["Account Name", `${state.profile.displayName}`],
      ["Mean Monthly Income", formatINR(assessment.volatility.meanMonthlyIncomePaise)],
      ["Conservative Monthly Income (P25)", formatINR(assessment.conservativeMonthlyIncomePaise)],
      ["Income Variability (CV%)", `${assessment.volatility.coefficientOfVariationPct.toFixed(1)}%`],
      ["Essential & Work Expenses / Mo", formatINR(assessment.monthlyEssentialExpensesPaise + assessment.monthlyBusinessCostsPaise)],
      ["Existing Obligations / Mo", formatINR(assessment.monthlyExistingObligationsPaise)],
      ["Safe Simulated Installment", `${formatINR(assessment.timelineVerifiedInstallmentPaise)} / month`],
      ["Hypothetical Principal Reference", `${formatINR(assessment.hypotheticalAffordablePrincipalPaise)} (${assessment.suggestedDurationMonths}m)`],
      ["Available Liquidity", `${formatINR(assessment.availableLiquidityPaise)} (~${assessment.emergencyCoverageDays} days)`],
    ];

    doc.setFontSize(10);
    for (const [k, v] of rows) {
      doc.setFont("helvetica", "bold");
      doc.text(k, left, y);
      doc.setFont("helvetica", "normal");
      doc.text(v, left + 250, y);
      y += 16;
    }

    y += 12;
    doc.setFont("helvetica", "bold");
    doc.text("Calculation Breakdown", left, y);
    y += 16;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    for (const w of assessment.waterfall) {
      doc.text(`${w.label}: ${formatINR(w.amountPaise)} -> ${formatINR(w.runningTotalPaise)}`, left, y);
      y += 14;
    }

    y += 12;
    doc.setFont("helvetica", "bold");
    doc.text("Assumptions & Limitations", left, y);
    y += 14;
    doc.setFont("helvetica", "normal");
    for (const line of [...assessment.assumptions, ...assessment.limitations]) {
      const wrapped = doc.splitTextToSize(`• ${line}`, 500);
      doc.text(wrapped, left, y);
      y += wrapped.length * 12 + 3;
    }

    doc.save(`flexicredit-report-${state.profile.uid}.pdf`);
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(assessment, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `flexicredit-report-${state.profile.uid}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AppShell
      title="Financial Reports"
      breadcrumbParent={{ label: "Insights", href: "/insights" }}
    >
      <div className="space-y-6">
        <div className="no-print fc-card p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs space-y-0.5">
            <h1 className="font-heading text-lg font-bold text-forest flex items-center gap-2">
              <FileCheck2 className="h-5 w-5 text-jade" />
              <span>Financial Assessment Document</span>
            </h1>
            <p className="text-stone">
              Report ID: <code className="font-mono">{assessment.assessmentId}</code> · Policy {assessment.policyVersion}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={downloadPdfReport} className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-4 py-2 text-xs font-semibold text-white hover:bg-forest-hover">
              <Download className="h-3.5 w-3.5" />
              <span>Download PDF</span>
            </button>
            <button type="button" onClick={exportJson} className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-white px-3.5 py-2 text-xs font-semibold text-forest">
              <FileText className="h-3.5 w-3.5" />
              <span>Export JSON</span>
            </button>
            <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-white px-3.5 py-2 text-xs font-semibold text-forest">
              <Printer className="h-3.5 w-3.5" />
              <span>Print</span>
            </button>
          </div>
        </div>

        <div className="fc-card p-6 sm:p-8 space-y-6">
          <div className="border-b border-hairline pb-4 flex flex-wrap justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-jade uppercase">flexicredit</div>
              <h2 className="font-heading text-xl font-bold text-forest mt-1">
                Simulated Cash-Flow & Affordability Summary — {state.profile.displayName}
              </h2>
            </div>
            <div className="text-xs text-stone text-right">
              <div>Generated: {assessment.computedAt.slice(0, 10)}</div>
              <div>Engine: {assessment.engineVersion}</div>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4 text-xs">
            <div className="fc-card-subtle p-4">
              <div className="text-stone">Conservative Monthly Income</div>
              <div className="text-lg font-bold text-forest tabular-nums mt-1">{formatINR(assessment.conservativeMonthlyIncomePaise)}</div>
            </div>
            <div className="fc-card-subtle p-4">
              <div className="text-stone">Safe Simulated Installment</div>
              <div className="text-lg font-bold text-jade tabular-nums mt-1">{formatINR(assessment.timelineVerifiedInstallmentPaise)}/mo</div>
            </div>
            <div className="fc-card-subtle p-4">
              <div className="text-stone">Emergency Coverage</div>
              <div className="text-lg font-bold text-ink tabular-nums mt-1">{assessment.emergencyCoverageDays} days</div>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <h3 className="font-bold text-forest text-sm">Calculation Steps</h3>
            {assessment.waterfall.map((w) => (
              <div key={w.key} className="flex justify-between py-2 border-b border-hairline last:border-b-0">
                <div>
                  <div className="font-semibold text-ink">{w.label}</div>
                  <div className="text-stone text-[11px]">{w.description}</div>
                </div>
                <div className="text-right tabular-nums font-bold text-forest">{formatINR(w.runningTotalPaise)}</div>
              </div>
            ))}
          </div>

          <div className="rounded-xl bg-ivory p-4 text-[11px] text-stone leading-relaxed">
            <strong>Disclaimer:</strong> {assessment.disclaimer}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
