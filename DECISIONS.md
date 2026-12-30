# FlexiCredit X — Architectural & Product Decisions

| ID | Decision | Rationale |
|---|---|---|
| ADR-001 | **pnpm TypeScript Monorepo (`apps/*`, `packages/*`, `functions/*`)** | Guarantees single source of truth for financial formulas, Zod schemas, design tokens, and localization across Web, Mobile, and Cloud Functions. |
| ADR-002 | **Integer Paise for All Monetary Math** | Eliminates IEEE-754 rounding errors in amortization schedules, waterfall decompositions, and daily liquidity simulations. |
| ADR-003 | **Explicit `YYYY-MM-DD` Calendar Dates with `Asia/Kolkata` Display Default** | Prevents off-by-one-day payout/repayment mismatches across client timezones. |
| ADR-004 | **Mulberry32 Seeded PRNG + Circular Block Bootstrap for Monte Carlo** | Ensures 100% reproducible simulations (`seed` + `policyVersion` + `dataRevision`) while preserving temporal clustering of dry spells and weekend surges. |
| ADR-005 | **Conservative Income = `min(p25_daily_equiv, mean - 0.5*std)` Bounded Non-Negative with Zero-Period Inclusion** | Prevents overestimating irregular gig income by explicitly counting zero-earning days rather than dropping them. |
| ADR-006 | **Timeline-Based Liquidity Check Mandatory Beyond Monthly Surplus** | A worker can have positive monthly net surplus yet miss a weekly/monthly installment if cash hits bottom right before payout; daily simulation catches timing mismatches. |
| ADR-007 | **Dual Cloud Mode (Full Cloud vs. Budget/Emulator Mode)** | Allows full Firebase Auth + Firestore real-time cross-device sync even when billing-enabled Cloud Functions/Gemini are off, clearly labeling locally computed assessments vs server-verified ones. |
| ADR-008 | **Admin Portal Integrated as Role-Gated Routes (`/admin`) in `apps/web`** | Avoids duplicating build/auth scaffolding while maintaining strict server-verified admin claim checks (`role == 'admin'`). |
| ADR-009 | **Worker Category Excluded from Affordability Formula** | Enforces algorithmic fairness: counterfactual invariance tests verify identical financial inputs produce identical affordability across all worker categories. |
| ADR-010 | **Multilingual Deterministic Fallback for `Flexi AI`** | Guarantees English, Hindi, and Marathi plain-language explanations work reliably offline or without Gemini API billing, while Gemini enhances conversational synthesis when configured. |
