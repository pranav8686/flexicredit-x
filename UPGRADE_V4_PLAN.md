# FlexiCredit X V4.0 — Signature Edition Upgrade Plan

> **Mandate:** Transform the existing FlexiCredit X V3.0 website and native mobile app into the Signature Edition while preserving 100% of verified financial algorithms, integer paise precision, Firebase UID auth/linking, real-time Firestore sync, and synthetic simulation disclosures. Zero hackathon/judge content.

## Architecture Audit (Pre-V4)
- **Monorepo:** 13 shared TypeScript packages (`@flexicredit/*`), Next.js 15 static export (`apps/web`), Expo Router RN app (`apps/mobile`), Cloud Functions (`functions/src`), Firestore Security Rules (`firestore.rules`).
- **Auth & Sync Preserved:** Single Firebase UID across Email, Google (`select_account`), Phone SMS (`RecaptchaVerifier`), Twilio Verify WhatsApp architecture (disabled until secrets set), and UID-preserving cross-device sync via Firestore subcollections.
- **V4 Evolution Areas:**
  1. Replace forest-green palette with **Espresso & Copper** signature system (`#30251F`, `#A66B4F`, `#D5B79E`, `#F5EFE7`, `#FFFCF8`, `#262321`, `#746B65`, `#E3D9CF`) plus 4 curated themes (**Oxblood & Ivory**, **Titanium & Bronze**, **Petrol & Sandstone**, **Mocha & Terracotta**) with Light, Dark, and System appearance modes and invariant semantic status colors.
  2. Upgrade mobile gestures (`react-native-gesture-handler` + `react-native-reanimated` + haptics) and motion tokens (150–250ms transitions, spring sheets, chart inspect crosshair, pinch-zoom, swipeable cards, reduced-motion & low-perf support).
  3. Add V4 financial intelligence modules: **Flexi Pulse**, **Flexi Business**, **Flexi Family**, **Flexi Vault**, **Flexi Passport**, **Flexi Autopilot**, **Flexi Subscriptions**, **Flexi Life**, **Flexi Recovery**, **Flexi Opportunities**, **FlexiTwin Pro**, **Flexi Compare**, **Flexi Radar**, **Flexi Lens**, **Flexi Calculator (11 formulas)**, **Flexi Tax (versioned India FY)**, **Flexi Travel**, **Flexi Wrapped**, **Flexi Learn & Coach**, **Flexi Voice**, **Flexi Studio**, and native **Android Home-Screen Widgets** (balances hidden by default).

## Implementation Phases
- **Phase A (Theme, Gestures, Navigation & Home):** `@flexicredit/design-tokens`, `@flexicredit/shared-types`, theme CSS custom properties, mobile gesture primitives, Home + Studio customization.
- **Phase B (Auth & Core Verification):** Preserve Email, Google, SMS OTP, linking, session revocation, offline queue, and single-UID isolation.
- **Phase C (High-Value Core Modules):** Pulse, Business, Vault, Subscriptions, Recovery, Calculator, Twin Pro.
- **Phase D (Extended Planning Modules):** Family (`Owner`/`Editor`/`Viewer` Firestore rules), Life, Learn & Coach, Voice, Passport, Travel, Tax, Wrapped, Compare, Lens.
- **Phase E & F (QA, Builds, Deploy):** Full Vitest suites, 16-project typecheck, `next build`, Expo Android prebuild + Metro export + native widget plugin, Playwright visual audit across Light/Dark/viewports, Firebase Hosting + Rules deploy.
