import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { onDocumentWritten } from "firebase-functions/v2/firestore";
import { defineSecret } from "firebase-functions/params";
import type {
  ExpenseRecord,
  IncomeRecord,
  ObligationRecord,
  UserProfile,
} from "@flexicredit/shared-types";
import {
  computeAffordabilityAssessment,
  DEFAULT_POLICY_CONFIG,
  detectStressRadarAlerts,
} from "@flexicredit/financial-engine";
import {
  buildDeterministicMultilingualExplanation,
  buildTrustedGeminiPrompt,
  type FlexiAiRequest,
} from "@flexicredit/ai-contracts";
import { fnv1aHash } from "@flexicredit/utilities";
import {
  aiCopilotProposalSchema,
  feedbackInputSchema,
  supportedLanguageSchema,
  whatsAppOtpRequestSchema,
  whatsAppOtpVerifySchema,
} from "@flexicredit/validation";

initializeApp();
const db = getFirestore();
const adminAuth = getAuth();

const geminiApiKey = defineSecret("GEMINI_API_KEY");
const twilioAccountSid = defineSecret("TWILIO_ACCOUNT_SID");
const twilioAuthToken = defineSecret("TWILIO_AUTH_TOKEN");
const twilioVerifyServiceSid = defineSecret("TWILIO_VERIFY_SERVICE_SID");

/**
 * Authoritative Assessment Recompute Trigger (Environment A).
 * Uses dataRevision comparison to guarantee stale runs never overwrite newer assessments.
 */
async function recomputeUserAssessment(uid: string): Promise<void> {
  const userRef = db.collection("users").doc(uid);
  const userSnap = await userRef.get();
  if (!userSnap.exists) return;

  const profile = userSnap.data() as UserProfile;
  const [incSnap, expSnap, obSnap] = await Promise.all([
    userRef.collection("income").get(),
    userRef.collection("expenses").get(),
    userRef.collection("obligations").get(),
  ]);

  const incomes = incSnap.docs.map((d) => d.data() as IncomeRecord);
  const expenses = expSnap.docs.map((d) => d.data() as ExpenseRecord);
  const obligations = obSnap.docs.map((d) => d.data() as ObligationRecord);

  const assessment = computeAffordabilityAssessment({
    profile,
    incomes,
    expenses,
    obligations,
    policy: DEFAULT_POLICY_CONFIG,
    computedBy: "cloud_function",
  });

  const targetRef = userRef.collection("assessments").doc("latest");
  await db.runTransaction(async (tx) => {
    const existing = await tx.get(targetRef);
    const existingRev = existing.exists ? Number(existing.data()?.dataRevision ?? 0) : 0;
    if (assessment.dataRevision < existingRev) {
      return;
    }
    tx.set(targetRef, {
      ...assessment,
      serverUpdatedAt: FieldValue.serverTimestamp(),
    });
  });

  const alerts = detectStressRadarAlerts(assessment);
  const batch = db.batch();
  for (const alert of alerts.slice(0, 3)) {
    const notifRef = userRef.collection("notifications").doc(alert.id);
    batch.set(
      notifRef,
      {
        id: alert.id,
        uid,
        category: "stress_warning",
        severity: alert.severity === "high_projected_stress" ? "warning" : "caution",
        title: alert.title,
        message: alert.explanation,
        deepLink: "/plan",
        read: false,
        dismissed: false,
        dedupeKey: `${alert.id}_${assessment.dataRevision}`,
        createdAt: new Date().toISOString(),
        serverUpdatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
  }
  await batch.commit();
}

export const onIncomeWriteRecompute = onDocumentWritten(
  { document: "users/{uid}/income/{docId}", region: "asia-south1", maxInstances: 5 },
  async (event) => {
    await recomputeUserAssessment(event.params.uid);
  },
);

export const onExpenseWriteRecompute = onDocumentWritten(
  { document: "users/{uid}/expenses/{docId}", region: "asia-south1", maxInstances: 5 },
  async (event) => {
    await recomputeUserAssessment(event.params.uid);
  },
);

/**
 * WhatsApp OTP Verification Request via Twilio Verify.
 * Never generates fake OTPs or stores plaintext codes. Returns failed-precondition if unconfigured.
 */
export const requestWhatsAppOtp = onCall(
  {
    region: "asia-south1",
    secrets: [twilioAccountSid, twilioAuthToken, twilioVerifyServiceSid],
    maxInstances: 5,
  },
  async (request) => {
    const parsed = whatsAppOtpRequestSchema.safeParse(request.data);
    if (!parsed.success) {
      throw new HttpsError("invalid-argument", "Valid E.164 phone number and WhatsApp consent are required.");
    }

    const sid = twilioAccountSid.value();
    const token = twilioAuthToken.value();
    const serviceSid = twilioVerifyServiceSid.value();
    const otpProvider = process.env.OTP_PROVIDER ?? "disabled";

    if (otpProvider !== "twilio_whatsapp" || !sid || !token || !serviceSid) {
      throw new HttpsError(
        "failed-precondition",
        "WhatsApp OTP is not configured on this deployment. Please use SMS, Google, or Email sign-in.",
      );
    }

    const phoneHash = fnv1aHash(parsed.data.phoneE164);
    const rateRef = db.collection("otpRateLimits").doc(phoneHash);
    const nowMs = Date.now();

    await db.runTransaction(async (tx) => {
      const snap = await tx.get(rateRef);
      const data = snap.exists ? snap.data() : null;
      const lastSentAt = Number(data?.lastSentAtMs ?? 0);
      const windowStart = Number(data?.windowStartMs ?? nowMs);
      const countInWindow = nowMs - windowStart > 3600_000 ? 0 : Number(data?.countInWindow ?? 0);

      if (nowMs - lastSentAt < 45_000) {
        throw new HttpsError("resource-exhausted", "Please wait before requesting another verification code.");
      }
      if (countInWindow >= 5) {
        throw new HttpsError("resource-exhausted", "Hourly verification limit reached for this request.");
      }

      tx.set(rateRef, {
        lastSentAtMs: nowMs,
        windowStartMs: nowMs - windowStart > 3600_000 ? nowMs : windowStart,
        countInWindow: countInWindow + 1,
        failedAttempts: 0,
      });
    });

    const authHeader = Buffer.from(`${sid}:${token}`).toString("base64");
    const body = new URLSearchParams({
      To: `whatsapp:${parsed.data.phoneE164}`,
      Channel: "whatsapp",
    });

    const resp = await fetch(`https://verify.twilio.com/v2/Services/${serviceSid}/Verifications`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${authHeader}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
    });

    if (!resp.ok) {
      throw new HttpsError("unavailable", "Unable to dispatch WhatsApp verification message at this time.");
    }

    await db.collection("systemAuditLogs").add({
      action: "whatsapp_otp_requested",
      phoneHash,
      timestamp: FieldValue.serverTimestamp(),
    });

    return { ok: true, resendCooldownSeconds: 45 };
  },
);

/**
 * WhatsApp OTP Verification & Custom Token Issuance with Protected Identity Registry.
 */
export const verifyWhatsAppOtp = onCall(
  {
    region: "asia-south1",
    secrets: [twilioAccountSid, twilioAuthToken, twilioVerifyServiceSid],
    maxInstances: 5,
  },
  async (request) => {
    const parsed = whatsAppOtpVerifySchema.safeParse(request.data);
    if (!parsed.success) {
      throw new HttpsError("invalid-argument", "Invalid verification request.");
    }

    const sid = twilioAccountSid.value();
    const token = twilioAuthToken.value();
    const serviceSid = twilioVerifyServiceSid.value();
    if (process.env.OTP_PROVIDER !== "twilio_whatsapp" || !sid || !token || !serviceSid) {
      throw new HttpsError("failed-precondition", "WhatsApp OTP provider is not configured.");
    }

    const phoneHash = fnv1aHash(parsed.data.phoneE164);
    const rateRef = db.collection("otpRateLimits").doc(phoneHash);
    const rateSnap = await rateRef.get();
    const failedAttempts = Number(rateSnap.data()?.failedAttempts ?? 0);
    if (failedAttempts >= 5) {
      throw new HttpsError("permission-denied", "Verification attempts exceeded. Request a new code.");
    }

    const authHeader = Buffer.from(`${sid}:${token}`).toString("base64");
    const body = new URLSearchParams({
      To: `whatsapp:${parsed.data.phoneE164}`,
      Code: parsed.data.code,
    });

    const resp = await fetch(`https://verify.twilio.com/v2/Services/${serviceSid}/VerificationCheck`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${authHeader}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
    });

    const result = (await resp.json()) as { status?: string };
    if (!resp.ok || result.status !== "approved") {
      await rateRef.set({ failedAttempts: failedAttempts + 1 }, { merge: true });
      throw new HttpsError("unauthenticated", "Verification code is invalid or expired.");
    }

    // Resolve or safely provision UID via authoritative phoneIdentityRegistry (prevents account takeover)
    const regRef = db.collection("phoneIdentityRegistry").doc(phoneHash);
    const targetUid = await db.runTransaction(async (tx) => {
      const regSnap = await tx.get(regRef);
      if (regSnap.exists && typeof regSnap.data()?.uid === "string") {
        return regSnap.data()!.uid as string;
      }

      // If caller is already authenticated and linking their own verified phone, bind to their UID
      if (request.auth?.uid) {
        tx.set(regRef, {
          uid: request.auth.uid,
          phoneHash,
          linkedAt: FieldValue.serverTimestamp(),
        });
        return request.auth.uid;
      }

      // Otherwise look up existing Firebase Auth user by phoneNumber or create a new user
      let uid: string;
      try {
        const existingUser = await adminAuth.getUserByPhoneNumber(parsed.data.phoneE164);
        uid = existingUser.uid;
      } catch {
        const created = await adminAuth.createUser({ phoneNumber: parsed.data.phoneE164 });
        uid = created.uid;
      }

      tx.set(regRef, {
        uid,
        phoneHash,
        linkedAt: FieldValue.serverTimestamp(),
      });
      return uid;
    });

    const customToken = await adminAuth.createCustomToken(targetUid, {
      verifiedPhoneChannel: "whatsapp",
    });

    await db.collection("systemAuditLogs").add({
      action: "whatsapp_otp_verified",
      uid: targetUid,
      phoneHash,
      timestamp: FieldValue.serverTimestamp(),
    });

    return { ok: true, customToken, uid: targetUid };
  },
);

/**
 * Revokes all active Firebase refresh tokens for the authenticated user ("Sign out all devices").
 */
export const revokeUserSessions = onCall(
  { region: "asia-south1", maxInstances: 3 },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError("unauthenticated", "Authentication required.");
    }
    const uid = request.auth.uid;
    await adminAuth.revokeRefreshTokens(uid);
    await db.collection("systemAuditLogs").add({
      action: "revoke_all_sessions",
      uid,
      timestamp: FieldValue.serverTimestamp(),
    });
    return { ok: true, revokedAt: new Date().toISOString() };
  },
);

/**
 * Stores user feedback securely for administrator review.
 */
export const submitUserFeedback = onCall(
  { region: "asia-south1", maxInstances: 3 },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError("unauthenticated", "Please sign in to submit feedback.");
    }
    const parsed = feedbackInputSchema.safeParse(request.data);
    if (!parsed.success) {
      throw new HttpsError("invalid-argument", "Invalid feedback submission.");
    }
    const ref = await db.collection("userFeedback").add({
      uid: request.auth.uid,
      ...parsed.data,
      status: "submitted",
      createdAt: new Date().toISOString(),
      serverTimestamp: FieldValue.serverTimestamp(),
    });
    return { ok: true, id: ref.id };
  },
);

/**
 * Flexi AI Multilingual Proxy (Gemini via Secret Manager, with deterministic fallback).
 */
export const flexiAiExplain = onCall(
  { region: "asia-south1", secrets: [geminiApiKey], maxInstances: 5 },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError("unauthenticated", "Authentication required to use Flexi AI.");
    }
    const uid = request.auth.uid;
    const payload = request.data as Partial<FlexiAiRequest>;
    const langParsed = supportedLanguageSchema.safeParse(payload.language ?? "en");
    const language = langParsed.success ? langParsed.data : "en";
    const question = typeof payload.question === "string" ? payload.question : "";
    const detailLevel = payload.detailLevel === "detailed" ? "detailed" : "simple";

    const userRef = db.collection("users").doc(uid);
    const [userSnap, incSnap, expSnap, obSnap] = await Promise.all([
      userRef.get(),
      userRef.collection("income").get(),
      userRef.collection("expenses").get(),
      userRef.collection("obligations").get(),
    ]);

    if (!userSnap.exists) {
      throw new HttpsError("not-found", "User profile not found.");
    }

    const profile = userSnap.data() as UserProfile;
    const assessment = computeAffordabilityAssessment({
      profile,
      incomes: incSnap.docs.map((d) => d.data() as IncomeRecord),
      expenses: expSnap.docs.map((d) => d.data() as ExpenseRecord),
      obligations: obSnap.docs.map((d) => d.data() as ObligationRecord),
      computedBy: "cloud_function",
    });

    const aiReq: FlexiAiRequest = {
      question,
      language,
      detailLevel,
      profileName: profile.displayName,
      assessment,
    };

    const apiKey = geminiApiKey.value();
    if (!apiKey) {
      return buildDeterministicMultilingualExplanation(aiReq);
    }

    try {
      const prompt = buildTrustedGeminiPrompt(aiReq, profile);
      const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: "application/json",
            },
          }),
        },
      );

      if (!resp.ok) {
        return buildDeterministicMultilingualExplanation(aiReq);
      }

      const json = (await resp.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        return buildDeterministicMultilingualExplanation(aiReq);
      }
      const parsed = aiCopilotProposalSchema.safeParse(JSON.parse(rawText));
      if (!parsed.success) {
        return buildDeterministicMultilingualExplanation(aiReq);
      }
      return {
        ...parsed.data,
        source: "gemini_cloud",
        disclaimer: assessment.disclaimer,
      };
    } catch {
      return buildDeterministicMultilingualExplanation(aiReq);
    }
  },
);

/**
 * Consent Revocation & Imported Synthetic Data Purge
 */
export const revokeMockConsentAndPurge = onCall(
  { region: "asia-south1", maxInstances: 3 },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError("unauthenticated", "Authentication required.");
    }
    const uid = request.auth.uid;
    const { consentId, purgeImportedRecords } = request.data as {
      consentId: string;
      purgeImportedRecords?: boolean;
    };
    if (!consentId) {
      throw new HttpsError("invalid-argument", "consentId is required.");
    }

    const userRef = db.collection("users").doc(uid);
    await userRef.collection("consents").doc(consentId).set(
      {
        status: "revoked",
        serverUpdatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    let purgedCount = 0;
    if (purgeImportedRecords) {
      for (const col of ["income", "expenses"]) {
        const snap = await userRef.collection(col).where("consentId", "==", consentId).get();
        const batch = db.batch();
        for (const d of snap.docs) {
          batch.delete(d.ref);
          purgedCount += 1;
        }
        await batch.commit();
      }
    }

    return { ok: true, consentId, purgedCount };
  },
);

/**
 * Server-Verified Admin Policy Update + Audit Log
 */
export const adminUpdatePolicy = onCall(
  { region: "asia-south1", maxInstances: 2 },
  async (request) => {
    if (!request.auth || request.auth.token.role !== "admin") {
      throw new HttpsError("permission-denied", "Admin custom claim required.");
    }
    const { policyVersion, notes } = request.data as { policyVersion: string; notes?: string };
    await db.collection("policyVersions").doc(policyVersion).set({
      policyVersion,
      updatedBy: request.auth.uid,
      notes: notes ?? "",
      updatedAt: FieldValue.serverTimestamp(),
    });
    await db.collection("systemAuditLogs").add({
      action: "policy_update",
      actorUid: request.auth.uid,
      policyVersion,
      timestamp: FieldValue.serverTimestamp(),
    });
    return { ok: true, policyVersion };
  },
);
