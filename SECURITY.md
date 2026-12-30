# FlexiCredit X — Security Architecture & Controls (V3.0)

## 1. Core Threat Model & Mitigations
- **Cross-User Data Exposure:** Firestore Security Rules enforce strict UID ownership (`request.auth != null && request.auth.uid == uid`) across every user subcollection (including `budgets` and assessments). Sensitive server collections (`phoneIdentityRegistry`, `otpRateLimits`, `systemAuditLogs`) deny all direct client reads and writes (`allow read, write: if false`).
- **Privilege Escalation:** Admin routes and administrative collections (`policyVersions`, `aggregateAnalytics`, `systemAuditLogs`, and `userFeedback` cross-user triage) require server-assigned Firebase Custom Claim (`request.auth.token.role == 'admin'`).
- **Unified Account Linking & OTP Controls:** Single Firebase UID acts as authoritative identity. Account merging is never done from unverified client email/phone claims. WhatsApp OTP uses a trusted Cloud Function design (`requestWhatsAppOtp` / `verifyWhatsAppOtp`) with E.164 normalization (`libphonenumber-js`), per-number rate limiting (`otpRateLimits`), fail-closed provider checks (never fake OTPs), and zero plaintext OTP logging.
- **Session & Local Device Lock Controls:** Security Center provides `revokeUserSessions` (Cloud Function calling `admin.auth().revokeRefreshTokens(uid)`) on web/mobile plus local app PIN/biometric screen lock on mobile (strictly unlocking an already authenticated local session).
- **Prompt Injection & AI Data Leakage:** `Flexi AI` receives structured numeric outputs from the deterministic engine, wraps user text in untrusted-input delimiters, validates structured action proposals via Zod, and never lets AI mutate Firestore without explicit user confirmation.
- **Malicious / Real Financial File Uploads:** Document import enforces strict file size limits, MIME/extension allowlists, untrusted-text sanitization, and explicit warnings rejecting real Aadhaar, PAN, UPI PINs, or bank credentials.
- **Replay & Duplicate Transactions:** Mutations carry client-generated `idempotencyKey` and monotonic `revision` fields checked before persistence.
- **Secret Hygiene:** Twilio Verify credentials, Gemini API keys, and Firebase Admin credentials belong exclusively in Google Secret Manager / server environment variables, never in `NEXT_PUBLIC_*` or `EXPO_PUBLIC_*` bundles.

## 2. Known Security Scope Limitations
- FlexiCredit X is a simulated affordability planning prototype using synthetic data, not a PCI-DSS, SOC 2, or RBI-regulated Account Aggregator production deployment.
- In Spark / Client Compute mode (when Cloud Functions are not deployed), assessments computed locally are explicitly marked `computedBy: "client_budget_mode"` rather than server-verified.
