# FlexiCredit X — Five-Minute Hackathon Demonstration Guide

## Overview
Demonstrates FZ-4 Financial Inclusion: why fixed-monthly-income rules fail irregular gig workers, how FlexiCredit X evaluates timeline liquidity and volatility, and how real-time Web + Android synchronization keeps worker records unified.

## Five-Minute Script
1. **Opening (0:00–0:30):** Contrast NITI Aayog's gig-economy context (7.7M in 2020–21, projected 23.5M by 2029–30) with fixed-EMI lending assumptions.
2. **Profile & Volatility (0:30–1:15):** Load the curated volatile delivery worker profile (12 months synthetic history). Highlight multi-source payouts, zero-income gaps, CV%, and HHI concentration.
3. **Live Cross-Device Sync (1:15–2:00):** Open Web + Android side-by-side on the same Firebase UID. Add a ₹2,500 synthetic payout on Mobile; watch Web update in real time and recompute assessment. Edit an expense on Web; verify Mobile updates.
4. **3-Scenario Stress & Baseline Comparison (2:00–3:00):** Compare Optimistic / Expected / Adverse scenarios; show adverse cash shortfall. Compare Fixed-Income Baseline vs FlexiCredit under identical parameters.
5. **Adaptive Optimization & Digital Twin (3:00–3:45):** Run Pareto optimizer to align repayments with payout cadence; branch `FlexiTwin` to simulate 5 missed workdays or a medical shock.
6. **Explainability, Multilingual AI & Fairness (3:45–4:30):** Inspect `ExplainMyCredit` waterfall & counterfactuals, switch `Flexi AI` to Hindi/Marathi, export PDF report, and show counterfactual fairness invariance (worker category = 0 impact).
7. **Closing (4:30–5:00):** Emphasize responsible simulation boundaries, privacy/consent controls, and real-time inclusion architecture.
