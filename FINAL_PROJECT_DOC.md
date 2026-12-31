# FlexiCredit X — Final Project Documentation

**Problem Statement:** FZ-4 — Financial Inclusion  
**Project Title:** FlexiCredit X — Income-Volatility-Aware Credit Affordability & Repayment Stress Assessment System  
**Tagline:** *Credit designed around the way you actually earn.*  
**Live Web App & PWA:** https://flexicredit-x.web.app  
**Demo Presentation Video (4m 56s):** https://youtu.be/HAioF87Sdao ([MP4 Download](https://github.com/pranav8686/flexicredit-x/raw/main/flexicredit-x-demo.mp4))  
**GitHub Repository:** https://github.com/pranav8686/flexicredit-x  

> **Important Simulation Notice:** FlexiCredit X is a simulated financial planning and affordability assessment platform built with synthetic (sample) financial data. It is **not** a real bank, loan app, credit bureau, or regulated Account Aggregator, and does not issue real loans or guaranteed approvals.

---

## 1. The Problem in Simple Words

Traditional loan and affordability checks are built for salaried workers who earn the exact same amount on the 1st of every month.

However, millions of Indians work in **gig, delivery, ride-sharing, freelance, small shop, seasonal, and daily-wage jobs**. According to NITI Aayog (June 2022) and PIB (`PRID 1837277`), India had an estimated **7.7 million gig workers in 2020–21**, projected to grow to **23.5 million by 2029–30**.

These workers face three real problems every week:
1. **Up-and-down income:** Good weeks and slow weeks (including zero-earning days) make simple monthly averages misleading.
2. **Work costs get ignored:** Fuel, vehicle maintenance, data, and business expenses are part of gross payouts, not real spendable income.
3. **Rigid EMI dates cause cash crunches:** Even when a worker earns enough over a full year, a fixed monthly due date right after a slow week forces them into missed payments, stress, or costly informal borrowing.

---

## 2. How FlexiCredit X Solves This

FlexiCredit X flips traditional affordability checks upside down: instead of forcing irregular earners into fixed monthly boxes, it tests **real cash-flow survival day by day**.

### Core Capabilities

1. **Safe Income & Volatility Analysis (`@flexicredit/financial-engine`)**
   - Counts **zero-earning days** instead of hiding them.
   - Measures income ups and downs clearly (Coefficient of Variation, Median Absolute Deviation, downside drops, and single-app reliance via HHI).
   - Uses a **conservative low-week baseline** (`min(25th percentile, Mean - 0.5 x SD)`) and separates work costs (like fuel/business expenses) from real take-home surplus.
   - Checks a **mandatory 90-day daily cash timeline** to verify the user's buffer never drops below safe emergency levels.

2. **3-Scenario Stress Testing & Baseline Comparison (`@flexicredit/simulation-engine`)**
   - Tests every proposed repayment plan across **Optimistic**, **Expected**, and **Adverse (Slow-Week)** conditions.
   - Compares a **traditional fixed-EMI schedule** against **FlexiCredit X adaptive schedules** (weekly, fortnightly, monthly, or payout-aligned) on the exact same transaction timeline.

3. **Probability Lab & Digital Twin (`FlexiTwin Pro`)**
   - **Probability Lab:** Runs **1,000 to 10,000** seeded Monte Carlo simulations using block bootstrap sampling so real slow-week streaks are preserved.
   - **FlexiTwin Pro:** Lets users safely test "what-if" life changes (adding a side income, buying a vehicle, facing a repair shock, or changing repayment terms) without modifying their saved ledger.

4. **Interactive 3D & Liquid Money Flow (`apps/web`)**
   - Visualizes how cash moves across **Cash Collateral**, **Credit Limit Boost**, **Emergency Reserve**, and **Goal-to-Credit Fund** using interactive **Luminous Liquid Channels** and a **Three.js 3D Cash Allocation Stage**.
   - Includes **10 light and dark themes**, smooth animated digit counters, and **Simple Worker Mode** for non-technical users.

5. **Everyday Financial Tools & Multilingual AI**
   - **Mock Account Aggregator:** Demonstrates transparent, time-bound, revocable data-sharing consent inspired by the Sahamati framework (using synthetic data only).
   - **Budgeting, Business P&L & Document Lens:** Automatic adaptive budgets (`Autopilot`), separate Personal vs. Business views, recurring subscription detection, CSV/JSON/statement import preview, 11 financial calculators, an illustrative India Tax Estimator, and exportable **Flexi Passport PDF** summaries.
   - **Multilingual Assistance (`EN / HI / MR`):** `Flexi AI` explains every number step by step in **English, Hindi, and Marathi**, with optional voice interaction and a deterministic local fallback.

6. **Real-Time Web, PWA & Mobile Sync**
   - Changes made on the **Web App / PWA** (`Next.js 15`) or **Native Mobile App** (`Expo React Native` for Android & iOS, plus Android widget preview) sync immediately through **Firebase Authentication** and **Cloud Firestore**.

---

## 3. Verified Benchmark Results

Evaluated across **200 synthetic worker profiles** in our automated benchmark suite (`pnpm benchmarks:run`):

| Metric | Traditional Fixed-EMI Baseline | FlexiCredit X Adaptive Plan |
|---|---|---|
| **Evaluated Synthetic Profiles** | `200` | `200` |
| **Median Simulated Shortfall Days** | **`47 days`** | **`2 days`** |
| **Fairness Invariance Across 10 Worker Types** | — | **`100%` Pass Rate** |

---

## 4. System Architecture

FlexiCredit X is built as a single **TypeScript pnpm Monorepo** so all financial formulas run identically across Web, Mobile, and Cloud Functions without duplicating business logic:

- **Web App & PWA (`apps/web`):** Next.js 15, React 19, Tailwind CSS, Recharts, Framer Motion, Three.js WebGL.
- **Mobile App (`apps/mobile`):** Expo SDK 52, React Native, Expo Router, Android/iOS architecture + Android home-screen widget support (`com.flexicredit.app`).
- **Shared Core Packages (`packages/*`):** 13 `@flexicredit/*` packages (`financial-engine`, `simulation-engine`, `optimization-engine`, `forecasting-engine`, `fairness-engine`, `ai-contracts`, `firebase-client`, `shared-types`, `validation`, `design-tokens`, `localization`, `utilities`, plus shared config).
- **Cloud Backend:** Firebase Auth (Google & Email), Cloud Firestore real-time sync with strict Security Rules, Firebase Cloud Functions, and Firebase Hosting.
- **Quality & CI:** Vitest unit, integration, and security test suites plus automated GitHub Actions CI.

---

## 5. Quick Local Setup

```bash
pnpm install
pnpm test
pnpm benchmarks:run
pnpm dev:web
```

---

## 6. Verified Research References

- **NITI Aayog (June 2022):** *India's Booming Gig and Platform Economy* (`7.7M` workers in 2020–21; projected `23.5M` by 2029–30).
- **Press Information Bureau (27 June 2022):** `PRID 1837277`.
- **Sahamati:** Account Aggregator consent-based data-sharing architecture (`https://sahamati.org.in/`).
