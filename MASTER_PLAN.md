# FlexiCredit X — Master Plan

**Problem Statement:** FZ-4 — Financial Inclusion  
**Product Name:** FlexiCredit X — Income-Volatility-Aware Credit Affordability and Repayment Stress Assessment System  
**Primary Tagline:** Financial freedom starts with clarity.  
**Secondary Tagline:** Credit designed around the way you actually earn.  
**Important Disclaimer:** FlexiCredit X is a simulated affordability assessment platform using synthetic financial information and illustrative assumptions. It is not a lending institution, credit bureau, regulated Account Aggregator, or loan approval service.

---

## 1. Strategic Objectives

1. **Demonstrate Volatility-Aware Affordability (FZ-4 Core):** Show why fixed-monthly-income averages mislead credit affordability for gig, daily-wage, and self-employed workers, and compute conservative, timeline-tested simulated repayment capacity.
2. **Real-Time Multi-Platform Sync:** Connect a Next.js Web Application (plus PWA) and a native Expo React Native Android/iOS application to one authoritative Firebase project (Auth + Cloud Firestore) with visible sync states (`Synced`, `Synchronizing`, `Offline / pending changes`).
3. **Explainability, Optimization & Inclusion:** Deliver three-scenario stress testing (Optimistic / Expected / Adverse), seeded Monte Carlo simulation (`Flexi Probability Lab`), Pareto-optimal adaptive repayment schedules, Financial Digital Twin (`FlexiTwin`), `ExplainMyCredit` calculation traces & deterministic counterfactuals, `Goal-to-Credit` reverse affordability, `Stress Radar`, `FlexiSplit`, multilingual support (English, Hindi, Marathi), and Fairness Invariance Testing across worker categories.
4. **Honest Engineering & Reproducibility:** Every formula, benchmark, and test result is derived from deterministic TypeScript packages and executable scripts. No fabricated scores, fake latency numbers, or unverified deployments.

---

## 2. Priority Execution Roadmap

### Phase P0 — Mandatory Core
- Monorepo initialization (`pnpm` workspaces + TypeScript project configuration).
- Shared packages: `shared-types`, `design-tokens`, `validation`, `localization`, `utilities`, `financial-engine`, `simulation-engine`, `optimization-engine`, `forecasting-engine`, `fairness-engine`, `firebase-client`, `ai-contracts`.
- Firebase architecture: `firebase.json`, `firestore.rules`, `firestore.indexes.json`, `storage.rules`, Cloud Functions (`functions/src`), and dual-mode runtime support (Environment A: full cloud; Environment B: budget/client-verified + emulator mode).
- Luxury editorial fintech brand identity (`#103D32` Deep Forest, `#317B62` Jade, `#B9D4BD` Soft Sage, `#F6F4ED` Warm Ivory, `#C8A46C` Champagne, `#242925` Graphite), custom SVG logo & wordmark, Manrope/Inter + Noto Sans Devanagari typography, tabular numerals.
- Public website + authenticated Web Command Center + Onboarding + Mock Account Aggregator + Transaction CRUD + Volatility/Affordability/3-Scenario Stress/Baseline Comparison/Optimization/Explainability/Early Warnings/Fairness Lab/PDF Reports.
- Genuine React Native (Expo Router) mobile app sharing the core engines, design tokens, validation, and Firebase backend (`com.flexicredit.app`).
- Comprehensive Vitest unit, integration, fairness invariance, and security rules tests.

### Phase P1 — High-Impact Differentiators
- `FlexiTwin` Financial Digital Twin with branching & timeline replay.
- `Flexi Probability Lab` (seeded Monte Carlo 1k / 5k / 10k paths with block bootstrap & web/background worker responsiveness).
- Statistical Cash-Flow Forecasting (rolling-origin validation with MAE/RMSE/Bias/Interval coverage).
- `Goal-to-Credit` Reverse Affordability Planner & Readiness Roadmap.
- `FlexiSplit` Smart Payout Allocation simulator.
- `Emergency Fund & Savings Intelligence` synced across devices.
- `Live Hackathon Command Center` (judge presentation mode, QR code, synthetic demo isolation) & `Impact Benchmark Dashboard`.
- `Simple Mode` for first-time digital users + Glossary.
- `Flexi AI` Multilingual Copilot (Gemini via Cloud Function with deterministic multilingual fallback).

### Phase P2 — Enhancements
- Voice-assisted accessibility (Web Speech API / Expo Speech with explicit consent & editable transcript).
- Synthetic Document & Data Import (CSV, JSON, synthetic statement parser with untrusted-input isolation).
- Experimental ML Lab (regularized linear / quantile baseline comparison with chronological split).
- Protected Admin & System Health Portal.
- PWA manifest, service worker, offline information & install guidance.
- Offline mutation queue with idempotency keys and replay.
- Synthetic Dataset Factory (500–5,000 profiles + 8 curated demo profiles).

---

## 3. Environment & Infrastructure Gates

Operations requiring external credentials or host installations (e.g., Node.js installation if missing from sandbox, Firebase project credentials, Gemini API key, GitHub push authentication, Expo EAS Android cloud build) are tracked transparently in `PROGRESS.md`, `DEPLOYMENT.md`, and `KNOWN_LIMITATIONS.md`.
