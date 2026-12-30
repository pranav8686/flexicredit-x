"use client";

import React from "react";
import { colors } from "@flexicredit/design-tokens";
import { FlexiLogo } from "@/components/FlexiLogo";
import { StressStatusBadge } from "@/components/StatusBadge";

export default function DevUiComponentPreviewPage() {
  const swatches = [
    ["Deep forest", colors.brand.forest],
    ["Jade", colors.brand.jade],
    ["Soft sage", colors.brand.sage],
    ["Warm ivory", colors.brand.ivory],
    ["White", colors.brand.white],
    ["Muted sand", colors.brand.sand],
    ["Ink", colors.brand.ink],
    ["Secondary", colors.brand.stone],
    ["Border", colors.brand.border],
  ] as const;

  return (
    <div className="min-h-screen bg-ivory text-ink p-8">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="flex items-center justify-between border-b border-hairline pb-4">
          <FlexiLogo />
          <span className="rounded-full bg-sage-soft px-3 py-1 text-xs font-mono text-forest">
            Internal Component Preview (Unlisted)
          </span>
        </div>

        <section className="space-y-3">
          <h2 className="font-heading text-lg font-bold text-forest">V3.0 Color Palette</h2>
          <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-3">
            {swatches.map(([name, hex]) => (
              <div key={name} className="fc-card p-2.5 space-y-1.5 text-[11px]">
                <div className="h-10 rounded-lg border border-hairline" style={{ backgroundColor: hex }} />
                <div className="font-semibold">{name}</div>
                <div className="font-mono text-stone">{hex}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="fc-card p-6 space-y-4">
          <h2 className="font-heading text-lg font-bold text-forest">Typography, Buttons & Semantic States</h2>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="min-touch rounded-xl bg-forest px-5 text-sm font-semibold text-white">Primary Action</button>
            <button type="button" className="min-touch rounded-xl bg-jade px-5 text-sm font-semibold text-white">Secondary Action</button>
            <button type="button" className="min-touch rounded-xl border border-hairline bg-white px-5 text-sm font-semibold text-forest">Outline Action</button>
          </div>
          <div className="flex flex-wrap gap-2">
            <StressStatusBadge status="no_projected_issue" label="Comfortable buffer" />
            <StressStatusBadge status="monitor" label="Watch cash timing" />
            <StressStatusBadge status="caution" label="Tight buffer" />
            <StressStatusBadge status="high_projected_stress" label="Projected shortfall" />
            <StressStatusBadge status="insufficient_data" label="Insufficient data" />
          </div>
          <div className="tabular-nums text-2xl font-bold text-forest">₹1,24,580.00</div>
        </section>
      </div>
    </div>
  );
}
