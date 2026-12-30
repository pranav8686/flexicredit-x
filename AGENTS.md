# FlexiCredit X — Engineering Agents & Collaboration Charter

This file records the specialized roles, boundaries, and handoff contracts used during autonomous construction of FlexiCredit X.

## Active Role Allocations

| Role | Scope & Owned Files |
|---|---|
| **Principal Architect & Firebase Lead** | Monorepo root, `firebase.json`, `firestore.rules`, `firestore.indexes.json`, `storage.rules`, `functions/src/*`, `packages/firebase-client`, `packages/shared-types` |
| **Financial & Quantitative Modelling Lead** | `packages/financial-engine`, `packages/simulation-engine`, `packages/optimization-engine`, `packages/forecasting-engine`, `packages/fairness-engine`, `datasets/generators` |
| **Design System & Web Full-Stack Lead** | `packages/design-tokens`, `packages/localization`, `apps/web` (Public Site, Command Center, AA Mock, Twin, Probability Lab, Judge & Admin portals, PWA) |
| **Mobile (Android/iOS) Lead** | `apps/mobile` (Expo Router, native screens, secure storage, haptics, offline queue, EAS build profiles) |
| **AI & Accessibility Lead** | `packages/ai-contracts`, Gemini Cloud Function proxy, deterministic EN/HI/MR explainer, Simple Mode, Voice assistance, WCAG 2.2 AA compliance |
| **QA, Security & DevOps Lead** | `tests/*`, `.github/workflows/*`, `scripts/*`, `TEST_REPORT.md`, `SECURITY.md`, `DEPLOYMENT.md` |

## Shared Contracts (Non-Negotiable)
1. Never duplicate financial math in `apps/web` or `apps/mobile`; import from `@flexicredit/*` packages.
2. All currency math uses integer paise (`Paise`).
3. Every assessment stores `engineVersion`, `policyVersion`, `dataRevision`, `computedBy`, and `seed`.
4. Never fabricate test passes, builds, or deployments in any doc.
