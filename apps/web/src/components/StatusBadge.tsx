import React from "react";
import { AlertTriangle, CheckCircle2, HelpCircle, ShieldAlert } from "lucide-react";
import type { StressClassification, VolatilityClassification } from "@flexicredit/shared-types";

export function StressStatusBadge({
  status,
  label,
}: {
  status: StressClassification;
  label: string;
}) {
  const styles: Record<
    StressClassification,
    { bg: string; text: string; border: string; Icon: typeof CheckCircle2 }
  > = {
    no_projected_issue: {
      bg: "bg-[#E8F4ED]",
      text: "text-[#1F6E4A]",
      border: "border-[#B7DFC7]",
      Icon: CheckCircle2,
    },
    monitor: {
      bg: "bg-[#EEF6F1]",
      text: "text-forest",
      border: "border-sage",
      Icon: AlertTriangle,
    },
    caution: {
      bg: "bg-[#FDF4E2]",
      text: "text-[#9A6300]",
      border: "border-[#EED39B]",
      Icon: AlertTriangle,
    },
    high_projected_stress: {
      bg: "bg-[#FCECEC]",
      text: "text-[#A63A3A]",
      border: "border-[#ECC0C0]",
      Icon: ShieldAlert,
    },
    insufficient_data: {
      bg: "bg-[#EFEFE9]",
      text: "text-[#4F5651]",
      border: "border-[#D2D2C9]",
      Icon: HelpCircle,
    },
  };

  const cfg = styles[status] ?? styles.insufficient_data;
  const Icon = cfg.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${cfg.bg} ${cfg.text} ${cfg.border}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function VolatilityBadge({
  classification,
  label,
}: {
  classification: VolatilityClassification;
  label: string;
}) {
  const map: Record<VolatilityClassification, StressClassification> = {
    stable: "no_projected_issue",
    mildly_irregular: "monitor",
    moderately_volatile: "caution",
    highly_volatile: "high_projected_stress",
    insufficient_information: "insufficient_data",
  };
  return <StressStatusBadge status={map[classification]} label={label} />;
}
