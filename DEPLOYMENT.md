# FlexiCredit X — Deployment Guide & Live Status (V3.0)

## 1. Environments
- **Environment A (Full Cloud — Blaze + Secrets):** Firebase Auth (Email, Google, Phone SMS), Firestore, Cloud Functions (`flexiAiExplain`, `requestWhatsAppOtp`, `verifyWhatsAppOtp`, `revokeUserSessions`, `submitUserFeedback`, reactive assessment triggers), Firebase Hosting, Secret Manager (`GEMINI_API_KEY`, `TWILIO_*`).
- **Environment B (Spark / Sample & Client Compute Mode):** Firebase Auth + Firestore real-time cross-device sync, static Next.js export (`apps/web/out`), deterministic client financial engine (`computedBy: "client_budget_mode"`), deterministic EN/HI/MR explanation fallback, WhatsApp OTP cleanly disabled until backend credentials are configured.

## 2. Verified Live & Local Artifacts (2026-12-13)
- **Live Website (Firebase Hosting V3.0):** `https://flexicredit-x.web.app` (deployed `113` files from `apps/web/out`, plus updated `firestore.rules` and `firestore.indexes.json` released to project `flexicredit-x`).
- **Web Static Export:** `apps/web/out` (18 static routes built cleanly via `pnpm build:web`).
- **Cloud Functions Compiled Output:** `functions/lib` (built cleanly via `pnpm build:functions`).
- **Mobile Android Metro Bundle:** `apps/mobile/dist-android` (`2,751` modules bundled cleanly via `expo export --platform android`).
- **Local Gradle JDK Note:** Installed Android Studio JBR is JDK 25 (`Unsupported class file major version 69` under Gradle `8.10.2`); build `.apk`/`.aab` using Expo EAS Cloud Build (`eas build`) or locally with `JAVA_HOME` pointing to JDK 17/21.

---

## 3. Step-by-Step Instructions for External Account Actions

See [INTEGRATION_SETUP.md](file:///c:/Users/prana/OneDrive/Desktop/flexicredit-x/INTEGRATION_SETUP.md) for detailed configuration steps for:
1. **GitHub Push:** Sign in via GitHub Desktop or `gh auth login` and publish/push `c:\Users\prana\OneDrive\Desktop\flexicredit-x`.
2. **Firebase Phone SMS / Google OAuth & Cloud Functions (optional upgrade):** Enable Phone sign-in in Firebase Console, add Android SHA-1 fingerprints if testing native APK OAuth/Phone Auth, and deploy functions with `GEMINI_API_KEY` / `TWILIO_*` secrets if enabling Blaze Cloud Functions & WhatsApp OTP.
3. **Installable Android APK via Expo EAS:**
   ```powershell
   cd apps/mobile
   npx eas-cli login
   npx eas-cli build -p android --profile preview
   ```
