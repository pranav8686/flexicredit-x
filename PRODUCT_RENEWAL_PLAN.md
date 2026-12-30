# FlexiCredit X v3.0 — Product Renewal Audit & Plan

**Product Name:** FlexiCredit X (`flexicredit` public brand)  
**Tagline:** Money, made more predictable.  
**Scope:** Simulated affordability assessment, cash-flow planning, and budgeting platform using synthetic financial data.

---

## 1. Codebase & UX Audit Findings (Pre-Renewal)

| Area | Observed Issue in Existing Build | V3.0 Renewal Action |
|---|---|---|
| **Branding & Copy** | Competition/hackathon terms (`Judge Mode`, `FZ-4`, `Hackathon Command Center`, `problem statement`, `demo for judges`) appeared on landing page, sidebar, manifest, localization, and `/judge`. | Remove **all** competition/judge copy and `/judge` route; replace with authentic fintech product identity (`flexicredit`, *Money, made more predictable.*) while preserving simulation disclosures. |
| **Design System** | Palette used `#103D32`/`#317B62`/`#F6F4ED`; lacked a private component preview page and formal 4px/8px spacing + component tokens. | Adopt V3.0 editorial palette (`#163A30`, `#427C63`, `#DCE8DC`, `#F8F7F2`, `#FFFFFF`, `#C6A477`, `#252824`, `#69776D`, `#E1E3DD`), `Manrope`/`Plus Jakarta Sans` + `Inter` + `Noto Sans Devanagari`, 44px touch targets, and `/dev-ui` dev-only component preview. |
| **Navigation & IA** | Desktop sidebar exposed 14 flat links (`Mock Account Aggregator`, `Probability Lab`, `Judge Mode`, `Benchmarks`, `Onboarding`, etc.), crowding navigation. Mobile bottom bar had `Simulate` instead of `Plan`. | Reorganize into 5 core sections (**Home**, **Activity**, **Plan**, **Insights**, **Profile**) with 9 concise sidebar groups on web and 5 clean bottom tabs (`Home`, `Activity`, `Plan`, `Insights`, `Profile`) on mobile. |
| **Home Dashboard** | Home mixed high-level balance/income with dense technical ratios, volatility charts, and widget toggles. | Redesign Home around customer clarity: greeting, primary cash balance card with hide/show toggle & sparkline, 3 secondary cards (Income, Expenses, Surplus), 4 compact quick actions, repayment outlook, 1 Flexi Brief insight, and ≤4 recent transactions. |
| **Authentication & Linking** | Only basic email/password, Google sign-in without `select_account`, and anonymous demo existed; no phone/WhatsApp OTP or multi-provider account linking. | Implement Google (`prompt: select_account`), Email/Password/Reset/Verification/Email-Link, 4-step Mobile Number OTP (`libphonenumber-js` E.164, Firebase Phone Auth SMS), Twilio Verify WhatsApp OTP backend architecture (disabled when unconfigured), and UID-preserving account linking + Security Center. |
| **Budgeting & Briefing** | No dedicated personal budgeting module or daily/weekly/monthly Flexi Brief existed. | Add `@flexicredit/financial-engine` adaptive & fixed budgeting + Flexi Brief deterministic summary generator, synced via Firestore `users/{uid}/budgets`. |
| **Admin vs Public Separation** | Fairness Lab and Benchmarks sat in main user sidebar. | Move Fairness Research, Synthetic Benchmarks, Feedback Review, Feature Flags, and System Health cleanly into protected `/admin` routes. |

---

## 2. Complete Feature Classification Inventory

| Existing / New Feature | Classification | Target Location in V3.0 |
|---|---|---|
| Core Volatility, Affordability, 3-Scenario Stress, Baseline Comparison | **Preserve & Reorganize** | `Plan → Affordability` (Baseline comparison inside expandable panel) |
| Adaptive Repayment Optimizer & Goal-to-Credit | **Merge & Improve** | `Plan → Affordability & Goals` |
| `FlexiTwin` Digital Twin | **Improve** | `Plan → Financial Planner` (templates, save/rename/compare/undo) |
| `FlexiSplit` & Savings Goals | **Merge & Improve** | `Plan → Savings & Budgets` (virtual savings spaces + adaptive budgets) |
| Personal Budgeting (Monthly/Weekly/Adaptive) | **New (V3.0)** | `Plan → Savings & Budgets` |
| Transaction Ledger, CSV Import/Export & Financial Calendar | **Improve** | `Activity` (unified Add flow, grouped dates, undo, projected vs recorded calendar) |
| `ExplainMyCredit`, Forecasting, Monte Carlo (`Probability Lab`) | **Reorganize** | `Insights` (Health Center, Flexi Brief, Timeline, and expandable Advanced Analysis) |
| `Flexi Brief` (Daily/Weekly/Monthly deterministic briefing) | **New (V3.0)** | `Home` highlight + `Insights` |
| `Flexi AI` Copilot (EN/HI/MR + Voice) | **Improve** | `Insights → Flexi AI 2.0` + contextual topbar launch |
| PDF & CSV Financial Reports | **Improve** | `Insights → Financial Reports` (clean fintech branding, zero hackathon text) |
| Mock Account Aggregator | **Reorganize** | `Profile → Privacy & Data Connections` (clearly labelled simulated connection) |
| Multilingual EN/HI/MR + Simple Mode + Accessibility | **Improve** | Complete UI translation coverage across auth, forms, nav, budgets, help, errors |
| Global Search, Help Center, Legal Privacy/Terms | **New / Improve** | Topbar Global Search + `/help` + `/legal/privacy` + `/legal/terms` |
| Mobile Number SMS OTP & WhatsApp OTP Architecture | **New (V3.0) — Requires External Config** | `/auth` & `functions/src` (Firebase Phone Auth + Twilio Verify backend) |
| Account Linking & Security / Device Management | **New (V3.0)** | `/profile` → `Security Center` + `revokeUserSessions` Cloud Function |
| Fairness Lab & Synthetic Benchmark Dashboard | **Remove from Public Interface** | Protected `/admin` research tools |
| Hackathon Judge Mode (`/judge`) & Competition Copy | **Remove Completely** | Deleted route, navigation, and all public copy |

---

## 3. Non-Negotiable Constraints
1. Preserve existing deterministic math (`@flexicredit/*` packages, integer paise, IST calendar dates, policy/engine versioning).
2. Never fabricate OTP delivery, SMS/WhatsApp sending, live bank connections, or test results.
3. Retain clear synthetic-simulation disclosures across reports, affordability workflows, and public pages.
