# FlexiCredit X — Income-Volatility-Aware Credit Affordability & Repayment Stress Assessment System

**Live Web App & PWA:** https://flexicredit-x.web.app  
**Demo Presentation Video (YouTube):** https://youtu.be/HAioF87Sdao (`4m 56s` presenter PiP + voiceover · [MP4 Download](./flexicredit-x-demo.mp4))  
**Final Project Doc (Simple English):** [FINAL_PROJECT_DOC.md](./FINAL_PROJECT_DOC.md) · [Download PDF](./flexicredit-x-final-project-doc.pdf)  
**Problem Statement:** FZ-4 — Financial Inclusion  
**Tagline:** *Financial freedom starts with clarity.* · *Credit designed around the way you actually earn.*

> **Simulation Disclaimer:** FlexiCredit X is a simulated affordability assessment platform using synthetic financial records and illustrative assumptions. It is not a real lending institution, credit bureau, regulated Account Aggregator, or loan approval service.

---

## Key Capabilities

1. **Deterministic Shared Financial Intelligence (`packages/financial-engine`):**
   - Zero-period-aware income volatility (CV%, MAD, downside deviation, drawdown, HHI source concentration).
   - Conservative monthly income (`min(P25, Mean - 0.5*SD)`), essential/business cost isolation, and mandatory 90-day timeline liquidity verification.
   - `ExplainMyCredit` calculation waterfall & deterministic counterfactual explanations.
2. **Stress, Baseline & Probability Labs (`packages/simulation-engine`):**
   - Mandatory FZ-4 3-Scenario Repayment Stress Simulator (Optimistic, Expected, Adverse) with same-day event-ordering sensitivity.
   - Traditional Fixed-Income Baseline vs FlexiCredit comparison under identical transaction timelines.
   - `Flexi Probability Lab`: Seeded Circular Block Bootstrap Monte Carlo (1k / 5k / 10k trajectories).
   - `FlexiTwin Pro`: Isolated hypothetical Digital Twin branching without mutating stored ledgers.
3. **Interactive Visual Experience (`apps/web`):**
   - **Visual B Money Flow & 3D Stage (`Flexi3DCashFlow`):** Luminous Liquid Channels + optional Three.js WebGL 3D cash allocation pipes across Cash Collateral, Limit Boost, Emergency Reserve, and Goal-to-Credit Fund.
   - **10 Light & Dark Color Palettes (`packages/design-tokens`):** Nordic Emerald & Alabaster default plus 9 curated themes, tactile Odometer digit counters, 3D tilt frosted glass cards, and animated Income Smoothing SVG diagrams.
4. **Adaptive Optimization & Reverse Planning (`packages/optimization-engine`):**
   - Weekly, fortnightly, monthly, and payout-aligned schedules with Pareto frontier ranking and explicit infeasibility reporting.
   - `Goal-to-Credit`: Step-by-step financial readiness roadmap.
5. **Forecasting, Fairness & Multilingual AI (`packages/forecasting-engine`, `fairness-engine`, `ai-contracts`):**
   - Chronological rolling-origin validation (MAE, RMSE, bias, interval coverage) comparing statistical baselines vs regularized linear regression.
   - 100% Counterfactual Worker-Category Invariance checks across 10 worker categories.
   - `Flexi AI` in English, Hindi, and Marathi with Simple Worker Mode, live What-If Sandbox sliders, voice support, and deterministic fallback.
6. **Cross-Platform Real-Time Sync (`apps/web`, `apps/mobile`, `packages/firebase-client`):**
   - Next.js 15 App + PWA (`apps/web`) and native Expo React Native Android/iOS app (`apps/mobile`, `com.flexicredit.app`) backed by shared Firebase Auth + Cloud Firestore + Cloud Functions (`functions/src`).

---

## Local Development Commands

```bash
# Install workspace dependencies
pnpm install

# Run all unit, integration, and security tests
pnpm test
pnpm test:integration
pnpm test:security

# Generate synthetic fixtures & run benchmark suite
pnpm datasets:generate
pnpm benchmarks:run

# Run Web App (http://localhost:3000)
pnpm dev:web

# Run Expo Mobile App
pnpm dev:mobile
```

---

## Verified External Research Sources

- **NITI Aayog (June 2022):** *India's Booming Gig and Platform Economy* (estimates 7.7M gig workers in 2020–21, projected 23.5M by 2029–30).
- **Press Information Bureau (27 June 2022):** PRID `1837277`.
- **Sahamati:** Account Aggregator consent-based data-sharing framework (`https://sahamati.org.in/`).
