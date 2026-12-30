export declare const onIncomeWriteRecompute: import("firebase-functions/core").CloudFunction<import("firebase-functions/firestore").FirestoreEvent<import("firebase-functions/core").Change<import("firebase-functions/firestore").DocumentSnapshot> | undefined, {
    uid: string;
    docId: string;
}>>;
export declare const onExpenseWriteRecompute: import("firebase-functions/core").CloudFunction<import("firebase-functions/firestore").FirestoreEvent<import("firebase-functions/core").Change<import("firebase-functions/firestore").DocumentSnapshot> | undefined, {
    uid: string;
    docId: string;
}>>;
/**
 * WhatsApp OTP Verification Request via Twilio Verify.
 * Never generates fake OTPs or stores plaintext codes. Returns failed-precondition if unconfigured.
 */
export declare const requestWhatsAppOtp: import("firebase-functions/https").CallableFunction<any, Promise<{
    ok: boolean;
    resendCooldownSeconds: number;
}>, unknown>;
/**
 * WhatsApp OTP Verification & Custom Token Issuance with Protected Identity Registry.
 */
export declare const verifyWhatsAppOtp: import("firebase-functions/https").CallableFunction<any, Promise<{
    ok: boolean;
    customToken: string;
    uid: string;
}>, unknown>;
/**
 * Revokes all active Firebase refresh tokens for the authenticated user ("Sign out all devices").
 */
export declare const revokeUserSessions: import("firebase-functions/https").CallableFunction<any, Promise<{
    ok: boolean;
    revokedAt: string;
}>, unknown>;
/**
 * Stores user feedback securely for administrator review.
 */
export declare const submitUserFeedback: import("firebase-functions/https").CallableFunction<any, Promise<{
    ok: boolean;
    id: string;
}>, unknown>;
/**
 * Flexi AI Multilingual Proxy (Gemini via Secret Manager, with deterministic fallback).
 */
export declare const flexiAiExplain: import("firebase-functions/https").CallableFunction<any, Promise<{
    source: string;
    disclaimer: string;
    summary: string;
    keyTakeaways: string[];
    language: "en" | "hi" | "mr";
    proposedScenarioAction?: {
        actionType: "none" | "run_stress_scenario" | "open_optimizer" | "open_twin";
        label: string;
        missedWorkingDaysPerMonth?: number | undefined;
        incomeMultiplier?: number | undefined;
        emergencyShockPaise?: number | undefined;
    } | undefined;
}>, unknown>;
/**
 * Consent Revocation & Imported Synthetic Data Purge
 */
export declare const revokeMockConsentAndPurge: import("firebase-functions/https").CallableFunction<any, Promise<{
    ok: boolean;
    consentId: string;
    purgedCount: number;
}>, unknown>;
/**
 * Server-Verified Admin Policy Update + Audit Log
 */
export declare const adminUpdatePolicy: import("firebase-functions/https").CallableFunction<any, Promise<{
    ok: boolean;
    policyVersion: string;
}>, unknown>;
//# sourceMappingURL=index.d.ts.map