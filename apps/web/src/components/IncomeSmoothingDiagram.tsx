"use client";

import React from "react";

/**
 * Theme-harmonized animated SVG diagram showing how irregular weekly payouts
 * are smoothed through P25 conservative filtering and a cash buffer into calm safe capacity.
 */
export function IncomeSmoothingDiagram({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`rounded-2xl border overflow-hidden transition-colors ${compact ? "p-3.5" : "p-5 sm:p-6"}`}
      style={{
        backgroundColor: "var(--fc-surface)",
        borderColor: "var(--fc-border)",
        color: "var(--fc-ink)",
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--fc-accent)" }}>
          <span className="h-2 w-2 rounded-full animate-pulse" style={{ backgroundColor: "var(--fc-accent)" }} />
          <span>How Volatility Smoothing Works</span>
        </span>
        <span className="text-[11px]" style={{ color: "var(--fc-muted)" }}>
          Conservative Buffer Engine · Simulated
        </span>
      </div>

      <svg
        viewBox="0 0 860 220"
        className="w-full h-auto rounded-xl"
        style={{ backgroundColor: "var(--fc-surface-muted)" }}
        role="img"
        aria-label="Diagram showing erratic weekly payouts passing through a protective reserve filter into a smooth predictable repayment allowance"
      >
        <defs>
          <linearGradient id="fcThemeFlow" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--fc-accent)" stopOpacity="0.45" />
            <stop offset="50%" stopColor="var(--fc-primary)" stopOpacity="0.9" />
            <stop offset="100%" stopColor="var(--fc-accent)" stopOpacity="0.95" />
          </linearGradient>
          <linearGradient id="fcCalmArea" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="var(--fc-accent)" stopOpacity="0.32" />
            <stop offset="100%" stopColor="var(--fc-accent)" stopOpacity="0.04" />
          </linearGradient>
        </defs>

        {/* Left Panel: Raw Irregular Payouts */}
        <rect x="14" y="16" width="234" height="186" rx="16" fill="var(--fc-surface)" stroke="var(--fc-border)" strokeWidth="1.5" />
        <text x="30" y="42" fill="var(--fc-primary)" fontSize="12" fontWeight="700">1. RAW IRREGULAR PAYOUTS</text>
        <text x="30" y="60" fill="var(--fc-muted)" fontSize="10">Peak weeks followed by zero-pay gaps</text>

        <rect x="36" y="112" width="24" height="58" rx="4" fill="var(--fc-accent)" opacity="0.7" />
        <rect x="70" y="76" width="24" height="94" rx="4" fill="var(--fc-primary)" />
        <rect x="104" y="162" width="24" height="8" rx="2" fill="#DC2626" opacity="0.88" />
        <text x="101" y="155" fill="#DC2626" fontSize="9" fontWeight="700">₹0 gap</text>
        <rect x="138" y="92" width="24" height="78" rx="4" fill="var(--fc-accent)" opacity="0.9" />
        <rect x="172" y="128" width="24" height="42" rx="4" fill="var(--fc-primary)" opacity="0.65" />
        <rect x="206" y="84" width="24" height="86" rx="4" fill="var(--fc-primary)" opacity="0.88" />
        <line x1="30" y1="170" x2="234" y2="170" stroke="var(--fc-border)" strokeWidth="1" />
        <text x="30" y="188" fill="var(--fc-muted)" fontSize="10">Naive averages overestimate capacity</text>

        {/* Flow 1 -> 2 */}
        <path d="M 248 110 C 282 110, 282 110, 314 110" fill="none" stroke="url(#fcThemeFlow)" strokeWidth="5" strokeLinecap="round" />
        <circle r="5" fill="var(--fc-accent)">
          <animateMotion dur="2.1s" repeatCount="indefinite" path="M 248 110 C 282 110, 282 110, 314 110" />
        </circle>

        {/* Center Node: Reserve & P25 Filter */}
        <rect x="314" y="24" width="232" height="170" rx="18" fill="var(--fc-surface)" stroke="var(--fc-accent)" strokeWidth="1.8" />
        <text x="332" y="50" fill="var(--fc-primary)" fontSize="12" fontWeight="700">2. RESERVE &amp; P25 FILTER</text>
        <text x="332" y="68" fill="var(--fc-muted)" fontSize="10">Locks 14-day survival buffer first</text>

        <rect x="332" y="84" width="196" height="32" rx="8" fill="var(--fc-surface-muted)" stroke="var(--fc-border)" />
        <text x="344" y="104" fill="var(--fc-ink)" fontSize="11" fontWeight="600">Conservative Baseline (P25 Floor)</text>

        <rect x="332" y="124" width="196" height="32" rx="8" fill="var(--fc-surface-muted)" stroke="var(--fc-border)" />
        <text x="344" y="144" fill="var(--fc-ink)" fontSize="11" fontWeight="600">Timeline Daily Liquidity Check</text>

        <text x="332" y="178" fill="var(--fc-muted)" fontSize="10">Excludes fuel costs &amp; self-transfers</text>

        {/* Flow 2 -> 3 */}
        <path d="M 546 110 C 578 110, 578 110, 612 110" fill="none" stroke="url(#fcThemeFlow)" strokeWidth="5" strokeLinecap="round" />
        <circle r="5" fill="var(--fc-primary)">
          <animateMotion dur="2.1s" begin="0.7s" repeatCount="indefinite" path="M 546 110 C 578 110, 578 110, 612 110" />
        </circle>

        {/* Right Panel: Smoothed Corridor */}
        <rect x="612" y="16" width="234" height="186" rx="16" fill="var(--fc-surface)" stroke="var(--fc-primary)" strokeWidth="1.5" />
        <text x="628" y="42" fill="var(--fc-primary)" fontSize="12" fontWeight="700">3. CALM, SAFE CAPACITY</text>
        <text x="628" y="60" fill="var(--fc-muted)" fontSize="10">Steady cushion even during slow weeks</text>

        <path d="M 628 118 Q 680 110, 730 114 T 830 108 L 830 168 L 628 168 Z" fill="url(#fcCalmArea)" />
        <path d="M 628 118 Q 680 110, 730 114 T 830 108" fill="none" stroke="var(--fc-accent)" strokeWidth="3" />
        <line x1="628" y1="142" x2="830" y2="142" stroke="var(--fc-primary)" strokeWidth="1.5" strokeDasharray="5 4" />
        <text x="632" y="136" fill="var(--fc-primary)" fontSize="10" fontWeight="700">Protected Buffer Line</text>
        <text x="628" y="188" fill="var(--fc-accent)" fontSize="10" fontWeight="600">Payout-aligned repayment schedule</text>
      </svg>
    </div>
  );
}
