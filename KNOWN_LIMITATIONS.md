# FlexiCredit X — Known Limitations & Scope Boundaries (V3.0)

1. **Synthetic Data Only:** All profiles, transactions, Data Connection consents, and benchmark figures are synthetic. No real bank accounts, Aadhaar/PAN, credit bureaus, or real lending partners are connected.
2. **Not a Credit Rating or Loan Offer:** Affordability classifications and simulated shortfall frequencies are educational/analytical outputs under documented assumptions, not real-world probabilities of default or loan approvals.
3. **Client Compute Attribution:** When Cloud Functions are not deployed or billing is disabled, assessments run deterministically in the client and are marked `computedBy: "client_budget_mode"` rather than server-verified.
4. **AI, WhatsApp OTP & Voice Availability:** Gemini responses require an authorized backend `GEMINI_API_KEY`; without it, `Flexi AI` uses the deterministic multilingual explanation engine. WhatsApp OTP remains disabled in the UI until Twilio Verify credentials and an approved WhatsApp sender are configured in Cloud Functions secrets (`TWILIO_*`). Voice recognition depends on host browser/device speech support.
5. **External Hosting / Build Gates:** Live Cloud Functions deployment (`firebase deploy --only functions`), GitHub repository push, and Expo EAS cloud APK build (`eas build`) require user account authentication and/or Firebase Blaze billing.
