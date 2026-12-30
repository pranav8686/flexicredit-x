# FlexiCredit X — Architecture

## 1. System Topology

```text
+-------------------------------------------------------------------------+
|                        CLIENT APPLICATIONS                              |
|                                                                         |
|  +-------------------------------+   +-------------------------------+  |
|  | Web App & PWA (apps/web)      |   | Mobile App (apps/mobile)      |  |
|  | Next.js + React + Tailwind    |   | Expo Router + React Native    |  |
|  | Recharts + Framer Motion      |   | Native Charts + Haptics       |  |
|  | Judge & Admin Routes          |   | Offline Queue + Local Storage |  |
|  +---------------+---------------+   +---------------+---------------+  |
|                  |                                   |                  |
|                  +-----------------+-----------------+                  |
|                                    |                                    |
|           Shared Monorepo Packages (TypeScript Single Source)           |
|  shared-types | validation | design-tokens | localization | utilities   |
|  financial-engine | simulation-engine | optimization-engine             |
|  forecasting-engine | fairness-engine | firebase-client | ai-contracts  |
+------------------------------------+------------------------------------+
                                     |
                                     v
+-------------------------------------------------------------------------+
|                    FIREBASE CLOUD INFRASTRUCTURE                        |
|                                                                         |
|  Firebase Authentication  <--->  Cloud Firestore (Authoritative DB)     |
|  (Shared UID Web/Mobile)         users/{uid}/income, expenses,          |
|                                  obligations, savingsGoals, consents,   |
|                                  assessments, simulations, plans,       |
|                                  notifications, reports, preferences    |
|                                                                         |
|  Firebase Cloud Functions (functions/src)                               |
|  - Authoritative Assessment Recompute (idempotent + revision checked)   |
|  - Flexi AI Copilot Proxy (Gemini API via Secret Manager + fallback)    |
|  - Stress Radar & Scheduled Digest Processor                            |
|  - Consent Enforcement & Data Deletion / Export                         |
|  - Protected Admin Role & Audit Logging                                 |
+-------------------------------------------------------------------------+
```

---

## 2. Monorepo Package Responsibilities

| Package | Responsibility |
|---|---|
| `@flexicredit/shared-types` | Canonical domain models, integer paise currency helpers, schema versions, sync state types |
| `@flexicredit/design-tokens` | Brand palette, semantic status tokens, typography scale, spacing, radii, chart palette |
| `@flexicredit/validation` | Zod schemas for transactions, onboarding, consents, simulations, API contracts, CSV rows |
| `@flexicredit/localization` | English (`en`), Hindi (`hi`), Marathi (`mr`) UI dictionaries, Simple Mode copy, glossary |
| `@flexicredit/utilities` | Deterministic PRNG (Mulberry32 / Xorshift), hashing, date/IST calendar utilities, formatting |
| `@flexicredit/financial-engine` | Volatility metrics, income concentration (HHI), conservative surplus, affordability, ExplainMyCredit waterfall & counterfactuals, Data Quality |
| `@flexicredit/simulation-engine` | 3-scenario daily/weekly cash-flow stress simulator, Baseline vs FlexiCredit comparator, Monte Carlo block-bootstrap (`Flexi Probability Lab`), Digital Twin (`FlexiTwin`) |
| `@flexicredit/optimization-engine` | Constraint-based adaptive repayment optimizer, payout-aligned scheduler, Pareto frontier builder, Goal-to-Credit reverse planner |
| `@flexicredit/forecasting-engine` | Statistical baselines (rolling median, EWA, seasonal-day-of-week), rolling-origin CV (MAE, RMSE, bias, coverage), experimental regularized linear model |
| `@flexicredit/fairness-engine` | Cohort disparity metrics, stratified matching, counterfactual invariance tester (worker-category invariant) |
| `@flexicredit/firebase-client` | Shared Firebase init, real-time Firestore snapshot listeners, sync state machine, idempotency keys, offline queue |
| `@flexicredit/ai-contracts` | Prompt-injection-safe structured context builders, Gemini schema contracts, deterministic multilingual explainer fallback |

---

## 3. Data & Sync Architecture

1. **Integer Paise Representation:** All monetary amounts are stored and computed in integer paise (`100 paise = ₹1`) to prevent floating-point drift. Display helpers format `INR` (`₹`) with tabular numerals (`font-variant-numeric: tabular-nums`).
2. **Calendar Dates:** Transaction dates use explicit `YYYY-MM-DD` strings anchored to `Asia/Kolkata` display semantics so dates never shift across timezones.
3. **Sync States:** Every subscribed collection tracks:
   - `synced`: Firestore snapshot listener active and `metadata.hasPendingWrites === false` and offline queue empty.
   - `synchronizing`: Local write in flight or `hasPendingWrites === true` while online.
   - `offline_pending`: Network unavailable or queued mutations persisted in local storage awaiting replay.
4. **Idempotency & Revision Control:**
   - Mutations carry `idempotencyKey`, `clientUpdatedAt`, `revision` (monotonically incremented), and `sourceDevice` (`web` | `mobile`).
   - Assessment documents carry `engineVersion`, `policyVersion`, `dataRevision`, `computedBy` (`cloud_function` | `client_budget_mode`), and `seed`.
   - Stale assessment writes (`newRevision < existingRevision`) are rejected.
5. **Dual-Mode Cloud Strategy:**
   - **Environment A (Full Cloud):** Cloud Functions compute authoritative assessments on transaction writes and expose Gemini-backed `Flexi AI` via Secret Manager.
   - **Environment B (Budget / Demo Mode):** Web and mobile connect to Firebase Auth + Firestore (or local Emulator) for real-time cross-device sync, run the identical deterministic TypeScript engine locally with explicit `computedBy: "client_budget_mode"` attribution, and use the deterministic multilingual explanation fallback when Gemini/Functions are disabled.

---

## 4. Security Boundaries

- Firestore Security Rules enforce `request.auth.uid == uid` on all `users/{uid}/**` subcollections.
- `demoProfiles` are read-only for authenticated users; `demoSessions/{sessionId}` are isolated per session owner/token.
- `policyVersions`, `aggregateAnalytics`, and `systemAuditLogs` disallow arbitrary client writes; admin mutations require custom claim `request.auth.token.role == 'admin'` verified on the server.
- No real banking APIs, Aadhaar/PAN, or user credentials are accepted or stored.
