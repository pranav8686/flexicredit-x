# FlexiCredit X — External Integration Setup Guide

All locally runnable features (deterministic engines, synthetic datasets, budgets, Flexi Brief, Digital Twin, Stress Simulator, Monte Carlo, ExplainMyCredit, PDF reports, and deterministic EN/HI/MR AI explanations) work without billing or third-party API secrets. Follow the steps below to activate external cloud services when ready.

---

## 1. Firebase Web & Android Configuration
- **Public Client Config:** Already wired in `apps/web/.env.local` and `apps/mobile/.env` for project `flexicredit-x` (gitignored).
- **Android Native Config (`google-services.json`):**
  1. In Firebase Console → **Project Settings → Your apps → Add app → Android** (`com.flexicredit.app`).
  2. Add SHA-1 and SHA-256 signing fingerprints (from `eas credentials` or local keystore) — required for Google Sign-In and Firebase Phone Auth Play Integrity.
  3. Download `google-services.json` into `apps/mobile/google-services.json` (gitignored) before native Android builds.
- **Google OAuth:** Enable **Google** under **Authentication → Sign-in method** in Firebase Console. Web uses `GoogleAuthProvider` with `prompt: "select_account"` so users can pick another Google account cleanly.

---

## 2. Firebase Phone Authentication (SMS OTP)
1. In Firebase Console → **Authentication → Sign-in method**, enable **Phone**.
2. Add your production hosting domain (`flexicredit-x.web.app`) under **Authentication → Settings → Authorized domains**.
3. Configure **SMS Region Policy** (e.g., allow `+91` India and target regions) to prevent toll fraud.
4. On Web, `RecaptchaVerifier` handles invisible/checkbox anti-abuse verification. On Android, add Play Integrity / SHA-256 fingerprints in Firebase Console.
5. Note Firebase Spark free tier includes limited daily SMS verifications; monitor quota before scaling.

---

## 3. Optional WhatsApp OTP (Twilio Verify Backend)
WhatsApp OTP is **disabled by default** until verified business sender credentials are stored in Google Secret Manager:
1. Obtain an approved Meta WhatsApp Business sender and a **Twilio Verify Service** (`VA...`).
2. Store secrets in Firebase Secret Manager (never in frontend `.env` files):
   ```powershell
   npx firebase-tools functions:secrets:set TWILIO_ACCOUNT_SID
   npx firebase-tools functions:secrets:set TWILIO_AUTH_TOKEN
   npx firebase-tools functions:secrets:set TWILIO_VERIFY_SERVICE_SID
   ```
3. Set `OTP_PROVIDER=twilio_whatsapp` in `functions/.env` and `NEXT_PUBLIC_ENABLE_WHATSAPP_OTP=true` in `apps/web/.env.local` (and `EXPO_PUBLIC_ENABLE_WHATSAPP_OTP=true` in `apps/mobile/.env`).
4. Deploy Cloud Functions (`npx firebase-tools deploy --only functions`, requires Blaze plan).
5. **Security behavior when unconfigured:** Client never generates fake OTP codes; backend returns `failed-precondition` explaining WhatsApp OTP is not configured on this deployment.

---

## 4. Gemini AI Cloud Copilot (`GEMINI_API_KEY`)
1. Store your key in Firebase Secret Manager:
   ```powershell
   npx firebase-tools functions:secrets:set GEMINI_API_KEY
   ```
2. Deploy Cloud Functions and set `NEXT_PUBLIC_ENABLE_AI_CLOUD_PROXY=true`.
3. When unavailable or disabled, `Flexi AI` automatically uses the deterministic EN/HI/MR explanation engine grounded in verified numbers.

---

## 5. GitHub & Expo EAS
- **GitHub:** Sign in via GitHub Desktop or `gh auth login`, then push branch `feature/product-renewal-v3` (or `main`) without committing `.env*` or `google-services.json`.
- **Expo EAS:** Run `npx eas-cli login` inside `apps/mobile`, then `npx eas-cli build -p android --profile preview` (APK) or `--profile production` (AAB).
