"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type {
  AffordabilityAssessment,
  AppearanceMode,
  BudgetPlan,
  BudgetProgressItem,
  BusinessInvoiceRecord,
  BusinessProfitLossSummary,
  ExpenseRecord,
  FamilyInvite,
  FamilyRole,
  FamilyWorkspace,
  FinanceWorkspaceScope,
  FlexiBriefSummary,
  FlexiStudioPreferences,
  IncomeRecord,
  InterfaceMode,
  LinkedProviderInfo,
  MockConsentRecord,
  NotificationItem,
  ObligationRecord,
  Paise,
  SavedDigitalTwinScenario,
  SavedFinancialPlan,
  SavingsGoal,
  SecurityPreferences,
  StressRadarAlert,
  SubscriptionPattern,
  SupportedLanguage,
  SyncHealthSnapshot,
  ThemeId,
  UserFeedbackItem,
  UserProfile,
  VaultDocumentRecord,
  WrappedReviewSummary,
} from "@flexicredit/shared-types";
import { resolveThemePalette, type ThemePalette } from "@flexicredit/design-tokens";
import { CURATED_DEMO_SPECS, generateBundleFromSpec } from "@flexicredit/dataset-factory";
import {
  buildSuggestedAdaptiveBudgets,
  computeAffordabilityAssessment,
  computeBusinessProfitLoss,
  detectRecurringSubscriptions,
  detectStressRadarAlerts,
  evaluateBudgetProgress,
  generateFlexiBrief,
  generateWrappedReview,
} from "@flexicredit/financial-engine";
import { forecastCashFlow, type CashFlowForecastResult } from "@flexicredit/forecasting-engine";
import {
  acceptFamilyInviteCloud,
  deleteUserSubdocument,
  getFirebaseClient,
  hasValidFirebaseConfig,
  OfflineMutationQueue,
  registerFamilyInviteCloud,
  saveFamilyWorkspaceCloud,
  subscribeFamilyWorkspaces,
  subscribeUserWorkspace,
  subscribeUserWorkspaceExtras,
  upsertUserSubdocument,
  upsertUserWorkspaceExtras,
  type StorageAdapter,
} from "@flexicredit/firebase-client";
import { createIdempotencyKey, fnv1aHash, getTodayIST } from "@flexicredit/utilities";
import {
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  GoogleAuthProvider,
  isSignInWithEmailLink,
  linkWithCredential,
  linkWithPhoneNumber,
  linkWithPopup,
  onAuthStateChanged,
  RecaptchaVerifier,
  sendEmailVerification,
  sendPasswordResetEmail,
  sendSignInLinkToEmail,
  signInWithCustomToken,
  signInWithEmailAndPassword,
  signInWithEmailLink,
  signInWithPhoneNumber,
  signInWithPopup,
  signOut,
  unlink,
  updatePassword,
  type ConfirmationResult,
  type User as FirebaseUser,
} from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { getFunctions, httpsCallable } from "firebase/functions";

const LOCAL_STATE_KEY = "flexicredit_v3_workspace_v1";
const LOCAL_EXTRAS_KEY = "flexicredit_v3_extras_v1";

const webStorageAdapter: StorageAdapter = {
  async getItem(key) {
    if (typeof window === "undefined") return null;
    return window.localStorage.getItem(key);
  },
  async setItem(key, value) {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(key, value);
  },
};

export interface FlexiWorkspaceState {
  profile: UserProfile;
  incomes: IncomeRecord[];
  expenses: ExpenseRecord[];
  obligations: ObligationRecord[];
  savingsGoals: SavingsGoal[];
  budgets: BudgetPlan[];
  businessInvoices: BusinessInvoiceRecord[];
  vaultDocuments: VaultDocumentRecord[];
  consents: MockConsentRecord[];
  notifications: NotificationItem[];
}

export interface WorkspaceExtras {
  hideBalances: boolean;
  savedPlans: SavedFinancialPlan[];
  savedTwinScenarios: SavedDigitalTwinScenario[];
  feedbackItems: UserFeedbackItem[];
  securityPrefs: SecurityPreferences;
  confirmedSubKeys: string[];
  ignoredSubKeys: string[];
  familyWorkspaces: FamilyWorkspace[];
  studioPreferences: FlexiStudioPreferences;
  completedLearnIds: string[];
}

export interface FlexiStoreContextValue {
  ready: boolean;
  firebaseConfigured: boolean;
  whatsAppOtpEnabled: boolean;
  cloudUser: FirebaseUser | null;
  authMode: "firebase_cloud" | "sample_sandbox";
  linkedProviders: LinkedProviderInfo[];
  state: FlexiWorkspaceState;
  extras: WorkspaceExtras;
  assessment: AffordabilityAssessment;
  budgetProgress: BudgetProgressItem[];
  briefDaily: FlexiBriefSummary;
  briefWeekly: FlexiBriefSummary;
  briefMonthly: FlexiBriefSummary;
  stressRadarAlerts: StressRadarAlert[];
  forecast30: CashFlowForecastResult;
  syncHealth: SyncHealthSnapshot;
  simulatedOffline: boolean;
  setSimulatedOffline: (offline: boolean) => void;
  toggleHideBalances: () => void;
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  interfaceMode: InterfaceMode;
  setInterfaceMode: (mode: InterfaceMode) => void;
  // V4 Signature Theme, Studio & Scope
  themeId: ThemeId;
  appearanceMode: AppearanceMode;
  resolvedPalette: ThemePalette;
  setTheme: (themeId: ThemeId) => void;
  setAppearanceMode: (mode: AppearanceMode) => void;
  workspaceScope: FinanceWorkspaceScope;
  setWorkspaceScope: (scope: FinanceWorkspaceScope) => void;
  businessSummary: BusinessProfitLossSummary;
  subscriptionSummary: {
    subscriptions: SubscriptionPattern[];
    totalMonthlyRecurringPaise: number;
    totalAnnualizedPaise: number;
  };
  wrappedMonthly: WrappedReviewSummary;
  wrappedAnnual: WrappedReviewSummary;
  updateStudioPreferences: (patch: Partial<FlexiStudioPreferences>) => void;
  resetStudioPreferences: () => void;
  addBusinessInvoice: (
    input: Omit<
      BusinessInvoiceRecord,
      "id" | "uid" | "revision" | "idempotencyKey" | "sourceDevice" | "clientUpdatedAt" | "schemaVersion"
    >,
  ) => Promise<void>;
  updateBusinessInvoiceStatus: (id: string, status: BusinessInvoiceRecord["status"]) => Promise<void>;
  addVaultDocument: (
    input: Omit<
      VaultDocumentRecord,
      "id" | "uid" | "revision" | "idempotencyKey" | "sourceDevice" | "clientUpdatedAt" | "schemaVersion"
    >,
  ) => Promise<void>;
  deleteVaultDocument: (id: string) => Promise<void>;
  confirmSubscription: (key: string) => void;
  ignoreSubscription: (key: string) => void;
  createFamilyWorkspace: (name: string) => FamilyWorkspace;
  createFamilyInvite: (workspaceId: string, role: "editor" | "viewer", invitedEmail?: string) => FamilyInvite | null;
  acceptFamilyInviteCode: (code: string) => boolean;
  updateFamilyMemberRole: (workspaceId: string, memberUid: string, role: FamilyRole) => void;
  removeFamilyMember: (workspaceId: string, memberUid: string) => void;
  addFamilySharedGoal: (workspaceId: string, title: string, targetPaise: Paise) => void;
  addFamilySharedBudget: (workspaceId: string, title: string, monthlyLimitPaise: Paise) => void;
  completeLearnLesson: (lessonId: string) => void;
  loadSampleProfile: (specId: string) => Promise<void>;
  startBlankSyntheticWorkspace: (displayName: string) => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  addIncome: (
    input: Omit<
      IncomeRecord,
      "id" | "uid" | "revision" | "idempotencyKey" | "sourceDevice" | "clientUpdatedAt" | "schemaVersion"
    >,
  ) => Promise<void>;
  updateIncome: (id: string, patch: Partial<IncomeRecord>) => Promise<void>;
  deleteIncome: (id: string) => Promise<void>;
  addExpense: (
    input: Omit<
      ExpenseRecord,
      "id" | "uid" | "revision" | "idempotencyKey" | "sourceDevice" | "clientUpdatedAt" | "schemaVersion"
    >,
  ) => Promise<void>;
  updateExpense: (id: string, patch: Partial<ExpenseRecord>) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  undoLastDelete: () => Promise<void>;
  hasUndoableDelete: boolean;
  addObligation: (
    input: Omit<
      ObligationRecord,
      "id" | "uid" | "revision" | "idempotencyKey" | "sourceDevice" | "clientUpdatedAt" | "schemaVersion"
    >,
  ) => Promise<void>;
  createBudget: (
    input: Omit<
      BudgetPlan,
      "id" | "uid" | "revision" | "idempotencyKey" | "sourceDevice" | "clientUpdatedAt" | "schemaVersion"
    >,
  ) => Promise<void>;
  deleteBudget: (id: string) => Promise<void>;
  applyAdaptiveSuggestedBudgets: () => Promise<void>;
  contributeSavingsGoal: (goalId: string, amountPaise: Paise, note?: string) => Promise<void>;
  createSavingsGoal: (title: string, category: SavingsGoal["category"], targetAmountPaise: Paise) => Promise<void>;
  saveFinancialPlan: (plan: Omit<SavedFinancialPlan, "id" | "createdAt">) => void;
  saveTwinScenario: (name: string, levers: Record<string, unknown>) => void;
  grantMockConsent: (input: {
    institutionId: string;
    institutionName: string;
    accountMaskedNumbers: string[];
    dataScopes: MockConsentRecord["dataScopes"];
    purpose: string;
    expiryDays: number;
  }) => Promise<MockConsentRecord>;
  revokeMockConsent: (consentId: string, purgeImported: boolean) => Promise<void>;
  submitFeedback: (input: Omit<UserFeedbackItem, "id" | "uid" | "status" | "createdAt">) => Promise<void>;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  dismissNotification: (id: string) => void;
  updateSecurityPrefs: (patch: Partial<SecurityPreferences>) => void;
  // Auth & Linking
  signInEmail: (email: string, password: string) => Promise<void>;
  registerEmail: (email: string, password: string, displayName: string) => Promise<void>;
  sendEmailMagicLink: (email: string) => Promise<void>;
  completeEmailMagicLinkIfPresent: (email: string) => Promise<boolean>;
  signInGoogle: (selectAccount?: boolean) => Promise<void>;
  sendSmsOtp: (e164Phone: string, containerId: string) => Promise<ConfirmationResult>;
  verifySmsOtp: (confirmation: ConfirmationResult, code: string) => Promise<void>;
  requestWhatsAppOtp: (e164Phone: string) => Promise<{ resendCooldownSeconds: number }>;
  verifyWhatsAppOtp: (e164Phone: string, code: string) => Promise<void>;
  linkGoogleAccount: () => Promise<void>;
  linkEmailPasswordAccount: (email: string, password: string) => Promise<void>;
  linkPhoneSmsAccount: (e164Phone: string, containerId: string) => Promise<ConfirmationResult>;
  unlinkAuthProvider: (providerId: string) => Promise<void>;
  changeAccountPassword: (newPassword: string) => Promise<void>;
  sendVerificationEmail: () => Promise<void>;
  revokeAllSessions: () => Promise<void>;
  deleteCurrentAccount: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
}

function buildDefaultState(specId = "curated_volatile_delivery", uidOverride?: string): FlexiWorkspaceState {
  const spec = CURATED_DEMO_SPECS.find((s) => s.id === specId) ?? CURATED_DEMO_SPECS[0]!;
  const bundle = generateBundleFromSpec(spec, uidOverride, 12);
  const initialAssessment = computeAffordabilityAssessment({
    profile: bundle.profile,
    incomes: bundle.incomes,
    expenses: bundle.expenses,
    obligations: bundle.obligations,
  });
  const budgets = buildSuggestedAdaptiveBudgets(bundle.profile.uid, initialAssessment);

  const sampleInvoices: BusinessInvoiceRecord[] = [
    {
      id: createIdempotencyKey("inv"),
      uid: bundle.profile.uid,
      invoiceNumber: "SYN-2026-104",
      clientName: "Metro Dispatch Fleet (Synthetic)",
      description: "Weekly route delivery settlement",
      amountPaise: 420_000,
      issuedDate: getTodayIST(),
      dueDate: getTodayIST(),
      status: "sent",
      sourceType: "delivery_payout",
      revision: 1,
      idempotencyKey: createIdempotencyKey("inv"),
      sourceDevice: "web",
      clientUpdatedAt: new Date().toISOString(),
      schemaVersion: "4.0",
    },
  ];
  const sampleVaultDocs: VaultDocumentRecord[] = [
    {
      id: createIdempotencyKey("doc"),
      uid: bundle.profile.uid,
      title: `${bundle.profile.displayName} — Synthetic Cash-Flow Summary`,
      folder: "statements",
      tags: ["synthetic", "cash-flow"],
      createdAtDate: getTodayIST(),
      amountPaise: initialAssessment.conservativeMonthlyIncomePaise,
      summaryText: "Auto-organized monthly synthetic summary document.",
      format: "pdf",
      revision: 1,
      idempotencyKey: createIdempotencyKey("doc"),
      sourceDevice: "web",
      clientUpdatedAt: new Date().toISOString(),
      schemaVersion: "4.0",
    },
  ];

  return {
    profile: {
      ...bundle.profile,
      themeId: "nordic-emerald",
      appearanceMode: "light",
      workspaceScope: "combined",
    },
    incomes: bundle.incomes,
    expenses: bundle.expenses,
    obligations: bundle.obligations,
    savingsGoals: bundle.savingsGoals,
    budgets,
    businessInvoices: sampleInvoices,
    vaultDocuments: sampleVaultDocs,
    consents: [],
    notifications: [],
  };
}

function buildBlankState(uid: string, displayName: string): FlexiWorkspaceState {
  const today = getTodayIST();
  return {
    profile: {
      uid,
      displayName,
      workerCategory: "freelancer",
      incomeFrequency: "irregular",
      preferredLanguage: "en",
      interfaceMode: "professional",
      timezone: "Asia/Kolkata",
      isSyntheticDemo: false,
      demoProfileId: null,
      currentLiquidBalancePaise: 0,
      emergencyFundBalancePaise: 0,
      onboardingCompleted: false,
      dataRevision: 1,
      revision: 1,
      idempotencyKey: createIdempotencyKey("blank"),
      sourceDevice: "web",
      clientUpdatedAt: new Date().toISOString(),
      schemaVersion: "1.0.0",
      createdAt: `${today}T09:00:00.000Z`,
    },
    incomes: [],
    expenses: [],
    obligations: [],
    savingsGoals: [],
    budgets: [],
    businessInvoices: [],
    vaultDocuments: [],
    consents: [],
    notifications: [],
  };
}

const DEFAULT_STUDIO_PREFS: FlexiStudioPreferences = {
  widgetOrder: ["wallet", "flow3d", "resilience", "pulse", "cashstrip", "kpis", "trend", "actions", "activity"],
  hiddenWidgets: [],
  density: "comfortable",
  lowPerformanceMode: false,
  favoriteTools: ["affordability", "twin", "calculator"],
  pulseCadence: "weekly",
  androidWidgetShowBalances: false,
};

function mergeStudioPreferences(raw?: Partial<FlexiStudioPreferences>): FlexiStudioPreferences {
  const existingOrder = Array.isArray(raw?.widgetOrder) ? raw.widgetOrder : DEFAULT_STUDIO_PREFS.widgetOrder;
  const mergedOrder = [
    ...existingOrder,
    ...DEFAULT_STUDIO_PREFS.widgetOrder.filter((k) => !existingOrder.includes(k)),
  ];
  return {
    ...DEFAULT_STUDIO_PREFS,
    ...raw,
    widgetOrder: mergedOrder,
  };
}

const DEFAULT_EXTRAS: WorkspaceExtras = {
  hideBalances: false,
  savedPlans: [],
  savedTwinScenarios: [],
  feedbackItems: [],
  securityPrefs: {
    localBiometricLockEnabled: false,
    pinLockEnabled: false,
    inactivityLockMinutes: 5,
    hideBalancesByDefault: false,
    twoFactorRecommended: true,
  },
  confirmedSubKeys: [],
  ignoredSubKeys: [],
  familyWorkspaces: [],
  studioPreferences: DEFAULT_STUDIO_PREFS,
  completedLearnIds: [],
};

const FlexiStoreContext = createContext<FlexiStoreContextValue | null>(null);

export function FlexiStoreProvider({ children }: { children: React.ReactNode }) {
  const firebaseOptions = useMemo(
    () => ({
      apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
      authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
      appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    }),
    [],
  );

  const firebaseConfigured = hasValidFirebaseConfig(firebaseOptions);
  const whatsAppOtpEnabled = process.env.NEXT_PUBLIC_ENABLE_WHATSAPP_OTP === "true";

  const [ready, setReady] = useState(false);
  const [cloudUser, setCloudUser] = useState<FirebaseUser | null>(null);
  const [state, setState] = useState<FlexiWorkspaceState>(() => buildDefaultState());
  const [extras, setExtras] = useState<WorkspaceExtras>(DEFAULT_EXTRAS);
  const [simulatedOffline, setSimulatedOffline] = useState(false);
  const [deletedUndoStack, setDeletedUndoStack] = useState<
    Array<{ kind: "income"; record: IncomeRecord } | { kind: "expense"; record: ExpenseRecord }>
  >([]);
  const [syncHealth, setSyncHealth] = useState<SyncHealthSnapshot>({
    status: "synced",
    pendingCount: 0,
    lastSyncedAt: new Date().toISOString(),
    lastLatencyMs: null,
    lastOperationSummary: "Sample workspace ready",
    online: true,
  });

  const queueRef = useRef<OfflineMutationQueue>(new OfflineMutationQueue(webStorageAdapter));
  const channelRef = useRef<BroadcastChannel | null>(null);
  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);

  const fbHandles = useMemo(() => {
    if (!firebaseConfigured) return null;
    return getFirebaseClient({
      options: firebaseOptions,
      useEmulator: process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATOR === "true",
      emulatorHost: process.env.NEXT_PUBLIC_FIREBASE_EMULATOR_HOST ?? "127.0.0.1",
      isBrowser: true,
    });
  }, [firebaseConfigured, firebaseOptions]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = window.localStorage.getItem(LOCAL_STATE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as FlexiWorkspaceState;
        if (parsed?.profile?.uid && Array.isArray(parsed.incomes)) {
          setState({
            ...parsed,
            budgets: Array.isArray(parsed.budgets) ? parsed.budgets : [],
            businessInvoices: Array.isArray(parsed.businessInvoices) ? parsed.businessInvoices : [],
            vaultDocuments: Array.isArray(parsed.vaultDocuments) ? parsed.vaultDocuments : [],
          });
        }
      }
      const savedExtras = window.localStorage.getItem(LOCAL_EXTRAS_KEY);
      if (savedExtras) {
        const parsedExtras = JSON.parse(savedExtras) as Partial<WorkspaceExtras>;
        setExtras({
          ...DEFAULT_EXTRAS,
          ...parsedExtras,
          studioPreferences: mergeStudioPreferences(parsedExtras.studioPreferences),
        });
      }
    } catch {
      // Ignore corrupt local state
    }

    if ("BroadcastChannel" in window) {
      const ch = new BroadcastChannel("flexicredit_v3_sync");
      ch.onmessage = (evt) => {
        if (evt.data?.type === "STATE_SYNC" && evt.data?.state && !cloudUser) {
          setState(evt.data.state as FlexiWorkspaceState);
        }
      };
      channelRef.current = ch;
    }
    setReady(true);
    return () => {
      channelRef.current?.close();
    };
  }, [cloudUser]);

  const [systemDark, setSystemDark] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setSystemDark(mq.matches);
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const themeId: ThemeId = state.profile.themeId ?? "nordic-emerald";
  const appearanceMode: AppearanceMode = state.profile.appearanceMode ?? "light";
  const workspaceScope: FinanceWorkspaceScope = state.profile.workspaceScope ?? "combined";

  const resolvedPalette = useMemo(
    () => resolveThemePalette(themeId, appearanceMode, systemDark),
    [themeId, appearanceMode, systemDark],
  );

  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    root.style.setProperty("--fc-primary", resolvedPalette.primary);
    root.style.setProperty("--fc-primary-hover", resolvedPalette.primaryHover);
    root.style.setProperty("--fc-accent", resolvedPalette.accent);
    root.style.setProperty("--fc-sand", resolvedPalette.sand);
    root.style.setProperty("--fc-bg", resolvedPalette.bg);
    root.style.setProperty("--fc-surface", resolvedPalette.surface);
    root.style.setProperty("--fc-surface-muted", resolvedPalette.surfaceMuted);
    root.style.setProperty("--fc-ink", resolvedPalette.ink);
    root.style.setProperty("--fc-muted", resolvedPalette.mutedText);
    root.style.setProperty("--fc-border", resolvedPalette.border);
    root.style.setProperty("--fc-border-strong", resolvedPalette.borderStrong);
    root.style.setProperty("--fc-on-primary", resolvedPalette.onPrimary);
    root.dataset.fcTheme = resolvedPalette.id;
    root.dataset.fcMode = resolvedPalette.mode;
    root.dataset.fcLowPerf = String(
      Boolean(state.profile.lowPerformanceMode || extras.studioPreferences.lowPerformanceMode),
    );
  }, [resolvedPalette, state.profile.lowPerformanceMode, extras.studioPreferences.lowPerformanceMode]);

  const commitLocalState = useCallback(
    (updater: (prev: FlexiWorkspaceState) => FlexiWorkspaceState, summary: string) => {
      setState((prev) => {
        const next = updater(prev);
        if (typeof window !== "undefined") {
          window.localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify(next));
          channelRef.current?.postMessage({ type: "STATE_SYNC", state: next });
        }
        return next;
      });

      setSyncHealth((prev) => ({
        ...prev,
        status: simulatedOffline ? "offline_pending" : "synced",
        pendingCount: simulatedOffline ? prev.pendingCount + 1 : 0,
        lastSyncedAt: simulatedOffline ? prev.lastSyncedAt : new Date().toISOString(),
        lastOperationSummary: summary,
        online: !simulatedOffline,
      }));
    },
    [simulatedOffline],
  );

  const commitExtras = useCallback(
    (updater: (prev: WorkspaceExtras) => WorkspaceExtras) => {
      setExtras((prev) => {
        const next = updater(prev);
        if (typeof window !== "undefined") {
          window.localStorage.setItem(LOCAL_EXTRAS_KEY, JSON.stringify(next));
        }
        if (fbHandles && cloudUser) {
          const { familyWorkspaces: _fw, ...cloudExtras } = next;
          void upsertUserWorkspaceExtras(fbHandles.db, cloudUser.uid, cloudExtras).catch(() => undefined);
        }
        return next;
      });
    },
    [fbHandles, cloudUser],
  );

  // Firebase Auth & Firestore listener lifecycle (clears state on account change/logout!)
  useEffect(() => {
    if (!fbHandles) return;
    let unsubWorkspace: (() => void) | null = null;
    let unsubExtras: (() => void) | null = null;
    let unsubFamily: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(fbHandles.auth, (user) => {
      setCloudUser(user);
      if (unsubWorkspace) {
        unsubWorkspace();
        unsubWorkspace = null;
      }
      if (unsubExtras) {
        unsubExtras();
        unsubExtras = null;
      }
      if (unsubFamily) {
        unsubFamily();
        unsubFamily = null;
      }

      if (user) {
        // Isolate account workspace cleanly when switching cloud users
        setState((prev) => (prev.profile.uid === user.uid ? prev : buildBlankState(user.uid, user.displayName ?? "FlexiCredit Member")));
        unsubWorkspace = subscribeUserWorkspace(
          fbHandles.db,
          user.uid,
          {
            onData: (partial) => {
              setState((prev) => ({
                ...prev,
                ...partial,
                profile: partial.profile ?? prev.profile,
                budgets: partial.budgets ?? prev.budgets,
                businessInvoices: partial.businessInvoices ?? prev.businessInvoices,
                vaultDocuments: partial.vaultDocuments ?? prev.vaultDocuments,
              }));
            },
            onSyncHealth: setSyncHealth,
            onError: () =>
              setSyncHealth((prev) => ({
                ...prev,
                status: "offline_pending",
                lastOperationSummary: "Reconnecting to Firestore...",
              })),
          },
          () => !simulatedOffline && (typeof navigator === "undefined" ? true : navigator.onLine),
          queueRef.current,
        );
        unsubExtras = subscribeUserWorkspaceExtras(fbHandles.db, user.uid, (cloudExtras) => {
          setExtras((prev) => ({
            ...prev,
            ...(cloudExtras as Partial<WorkspaceExtras>),
            studioPreferences: mergeStudioPreferences(
              (cloudExtras.studioPreferences as Partial<FlexiStudioPreferences> | undefined) ??
                prev.studioPreferences,
            ),
          }));
        });
        unsubFamily = subscribeFamilyWorkspaces(fbHandles.db, user.uid, (items) => {
          setExtras((prev) => ({ ...prev, familyWorkspaces: items }));
        });
      }
    });

    return () => {
      unsubAuth();
      if (unsubWorkspace) unsubWorkspace();
      if (unsubExtras) unsubExtras();
      if (unsubFamily) unsubFamily();
    };
  }, [fbHandles, simulatedOffline]);

  useEffect(() => {
    if (!simulatedOffline && fbHandles && cloudUser) {
      void queueRef.current.flush(fbHandles.db, cloudUser.uid);
    }
  }, [simulatedOffline, fbHandles, cloudUser]);

  const linkedProviders = useMemo<LinkedProviderInfo[]>(() => {
    if (!cloudUser) return [];
    return cloudUser.providerData.map((p) => ({
      providerId: (p.providerId as LinkedProviderInfo["providerId"]) ?? "password",
      label:
        p.providerId === "google.com"
          ? "Google"
          : p.providerId === "phone"
            ? "Mobile Number"
            : p.providerId === "apple.com"
              ? "Apple"
              : "Email & Password",
      identifier: p.email ?? p.phoneNumber ?? null,
      verified: p.providerId === "phone" ? true : cloudUser.emailVerified,
    }));
  }, [cloudUser]);

  const assessment = useMemo(
    () =>
      computeAffordabilityAssessment({
        profile: state.profile,
        incomes: state.incomes,
        expenses: state.expenses,
        obligations: state.obligations,
        computedBy: "client_budget_mode",
      }),
    [state.profile, state.incomes, state.expenses, state.obligations],
  );

  const budgetProgress = useMemo(
    () => evaluateBudgetProgress(state.budgets, state.expenses),
    [state.budgets, state.expenses],
  );

  const briefDaily = useMemo(
    () =>
      generateFlexiBrief({
        period: "daily",
        incomes: state.incomes,
        expenses: state.expenses,
        obligations: state.obligations,
        savingsGoals: state.savingsGoals,
        assessment,
      }),
    [state.incomes, state.expenses, state.obligations, state.savingsGoals, assessment],
  );

  const briefWeekly = useMemo(
    () =>
      generateFlexiBrief({
        period: "weekly",
        incomes: state.incomes,
        expenses: state.expenses,
        obligations: state.obligations,
        savingsGoals: state.savingsGoals,
        assessment,
      }),
    [state.incomes, state.expenses, state.obligations, state.savingsGoals, assessment],
  );

  const briefMonthly = useMemo(
    () =>
      generateFlexiBrief({
        period: "monthly",
        incomes: state.incomes,
        expenses: state.expenses,
        obligations: state.obligations,
        savingsGoals: state.savingsGoals,
        assessment,
      }),
    [state.incomes, state.expenses, state.obligations, state.savingsGoals, assessment],
  );

  const stressRadarAlerts = useMemo(() => detectStressRadarAlerts(assessment), [assessment]);

  const forecast30 = useMemo(
    () => forecastCashFlow(state.incomes, state.expenses, state.profile.currentLiquidBalancePaise, 30),
    [state.incomes, state.expenses, state.profile.currentLiquidBalancePaise],
  );

  const mergedNotifications = useMemo(() => {
    const existingKeys = new Set(state.notifications.map((n) => n.dedupeKey));
    const derived: NotificationItem[] = stressRadarAlerts
      .filter((a) => !existingKeys.has(`${a.id}_${assessment.dataRevision}`))
      .map((a) => ({
        id: `notif_${a.id}`,
        uid: state.profile.uid,
        category: "stress_warning",
        severity: a.severity === "high_projected_stress" ? "warning" : a.severity === "caution" ? "caution" : "info",
        title: a.title,
        message: a.explanation,
        deepLink: "/plan",
        read: false,
        dismissed: false,
        dedupeKey: `${a.id}_${assessment.dataRevision}`,
        createdAt: new Date().toISOString(),
        revision: 1,
        idempotencyKey: `notif_${a.id}`,
        sourceDevice: "web",
        clientUpdatedAt: new Date().toISOString(),
        schemaVersion: "1.0.0",
      }));
    return [...state.notifications.filter((n) => !n.dismissed), ...derived];
  }, [state.notifications, stressRadarAlerts, assessment.dataRevision, state.profile.uid]);

  const effectiveState: FlexiWorkspaceState = useMemo(
    () => ({ ...state, notifications: mergedNotifications }),
    [state, mergedNotifications],
  );

  const persistProfileCloud = useCallback(
    async (profile: UserProfile) => {
      if (!fbHandles || !cloudUser) return;
      await setDoc(
        doc(fbHandles.db, "users", cloudUser.uid),
        { ...profile, serverUpdatedAt: serverTimestamp() },
        { merge: true },
      );
    },
    [fbHandles, cloudUser],
  );

  const loadSampleProfile = useCallback(
    async (specId: string) => {
      const uid = cloudUser?.uid;
      const next = buildDefaultState(specId, uid);
      commitLocalState(() => next, `Loaded sample profile: ${next.profile.displayName}`);

      if (fbHandles && cloudUser) {
        await persistProfileCloud(next.profile);
        await Promise.all([
          ...next.incomes.slice(0, 50).map((i) =>
            upsertUserSubdocument(fbHandles.db, cloudUser.uid, "income", i, queueRef.current, !simulatedOffline),
          ),
          ...next.expenses.slice(0, 50).map((e) =>
            upsertUserSubdocument(fbHandles.db, cloudUser.uid, "expenses", e, queueRef.current, !simulatedOffline),
          ),
          ...next.obligations.map((o) =>
            upsertUserSubdocument(fbHandles.db, cloudUser.uid, "obligations", o, queueRef.current, !simulatedOffline),
          ),
          ...next.savingsGoals.map((g) =>
            upsertUserSubdocument(fbHandles.db, cloudUser.uid, "savingsGoals", g, queueRef.current, !simulatedOffline),
          ),
          ...next.budgets.map((b) =>
            upsertUserSubdocument(fbHandles.db, cloudUser.uid, "budgets", b, queueRef.current, !simulatedOffline),
          ),
        ]);
      }
    },
    [cloudUser, commitLocalState, fbHandles, persistProfileCloud, simulatedOffline],
  );

  const startBlankSyntheticWorkspace = useCallback(
    async (displayName: string) => {
      const uid = cloudUser?.uid ?? createIdempotencyKey("user");
      const next = buildBlankState(uid, displayName);
      commitLocalState(() => next, "Initialized clean financial workspace");
      if (fbHandles && cloudUser) {
        await persistProfileCloud(next.profile);
      }
    },
    [cloudUser, commitLocalState, fbHandles, persistProfileCloud],
  );

  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      const updated: UserProfile = {
        ...state.profile,
        ...patch,
        revision: state.profile.revision + 1,
        dataRevision: state.profile.dataRevision + 1,
        clientUpdatedAt: new Date().toISOString(),
        idempotencyKey: createIdempotencyKey("prof"),
      };
      commitLocalState((prev) => ({ ...prev, profile: updated }), "Updated preferences");
      await persistProfileCloud(updated);
    },
    [state.profile, commitLocalState, persistProfileCloud],
  );

  const addIncome = useCallback(
    async (
      input: Omit<
        IncomeRecord,
        "id" | "uid" | "revision" | "idempotencyKey" | "sourceDevice" | "clientUpdatedAt" | "schemaVersion"
      >,
    ) => {
      const id = createIdempotencyKey("inc");
      const rec: IncomeRecord = {
        ...input,
        id,
        uid: cloudUser?.uid ?? state.profile.uid,
        revision: 1,
        idempotencyKey: id,
        sourceDevice: "web",
        clientUpdatedAt: new Date().toISOString(),
        schemaVersion: "1.0.0",
      };
      commitLocalState(
        (prev) => ({
          ...prev,
          profile: { ...prev.profile, dataRevision: prev.profile.dataRevision + 1 },
          incomes: [rec, ...prev.incomes],
        }),
        `Added income (${rec.sourceName})`,
      );
      if (fbHandles && cloudUser) {
        await upsertUserSubdocument(fbHandles.db, cloudUser.uid, "income", rec, queueRef.current, !simulatedOffline);
      }
    },
    [cloudUser, state.profile.uid, commitLocalState, fbHandles, simulatedOffline],
  );

  const updateIncome = useCallback(
    async (id: string, patch: Partial<IncomeRecord>) => {
      let target: IncomeRecord | null = null;
      commitLocalState(
        (prev) => ({
          ...prev,
          profile: { ...prev.profile, dataRevision: prev.profile.dataRevision + 1 },
          incomes: prev.incomes.map((i) => {
            if (i.id !== id) return i;
            target = { ...i, ...patch, revision: i.revision + 1, clientUpdatedAt: new Date().toISOString(), sourceDevice: "web" };
            return target;
          }),
        }),
        "Updated income record",
      );
      if (fbHandles && cloudUser && target) {
        await upsertUserSubdocument(fbHandles.db, cloudUser.uid, "income", target, queueRef.current, !simulatedOffline);
      }
    },
    [commitLocalState, fbHandles, cloudUser, simulatedOffline],
  );

  const deleteIncome = useCallback(
    async (id: string) => {
      const existing = state.incomes.find((i) => i.id === id);
      if (existing) {
        setDeletedUndoStack((s) => [{ kind: "income", record: existing }, ...s.slice(0, 4)]);
      }
      commitLocalState(
        (prev) => ({
          ...prev,
          profile: { ...prev.profile, dataRevision: prev.profile.dataRevision + 1 },
          incomes: prev.incomes.filter((i) => i.id !== id),
        }),
        "Removed income record",
      );
      if (fbHandles && cloudUser) {
        await deleteUserSubdocument(fbHandles.db, cloudUser.uid, "income", id, queueRef.current, !simulatedOffline);
      }
    },
    [state.incomes, commitLocalState, fbHandles, cloudUser, simulatedOffline],
  );

  const addExpense = useCallback(
    async (
      input: Omit<
        ExpenseRecord,
        "id" | "uid" | "revision" | "idempotencyKey" | "sourceDevice" | "clientUpdatedAt" | "schemaVersion"
      >,
    ) => {
      const id = createIdempotencyKey("exp");
      const rec: ExpenseRecord = {
        ...input,
        id,
        uid: cloudUser?.uid ?? state.profile.uid,
        revision: 1,
        idempotencyKey: id,
        sourceDevice: "web",
        clientUpdatedAt: new Date().toISOString(),
        schemaVersion: "1.0.0",
      };
      commitLocalState(
        (prev) => ({
          ...prev,
          profile: { ...prev.profile, dataRevision: prev.profile.dataRevision + 1 },
          expenses: [rec, ...prev.expenses],
        }),
        `Added expense (${rec.category})`,
      );
      if (fbHandles && cloudUser) {
        await upsertUserSubdocument(fbHandles.db, cloudUser.uid, "expenses", rec, queueRef.current, !simulatedOffline);
      }
    },
    [cloudUser, state.profile.uid, commitLocalState, fbHandles, simulatedOffline],
  );

  const updateExpense = useCallback(
    async (id: string, patch: Partial<ExpenseRecord>) => {
      let target: ExpenseRecord | null = null;
      commitLocalState(
        (prev) => ({
          ...prev,
          profile: { ...prev.profile, dataRevision: prev.profile.dataRevision + 1 },
          expenses: prev.expenses.map((e) => {
            if (e.id !== id) return e;
            target = { ...e, ...patch, revision: e.revision + 1, clientUpdatedAt: new Date().toISOString(), sourceDevice: "web" };
            return target;
          }),
        }),
        "Updated expense record",
      );
      if (fbHandles && cloudUser && target) {
        await upsertUserSubdocument(fbHandles.db, cloudUser.uid, "expenses", target, queueRef.current, !simulatedOffline);
      }
    },
    [commitLocalState, fbHandles, cloudUser, simulatedOffline],
  );

  const deleteExpense = useCallback(
    async (id: string) => {
      const existing = state.expenses.find((e) => e.id === id);
      if (existing) {
        setDeletedUndoStack((s) => [{ kind: "expense", record: existing }, ...s.slice(0, 4)]);
      }
      commitLocalState(
        (prev) => ({
          ...prev,
          profile: { ...prev.profile, dataRevision: prev.profile.dataRevision + 1 },
          expenses: prev.expenses.filter((e) => e.id !== id),
        }),
        "Removed expense record",
      );
      if (fbHandles && cloudUser) {
        await deleteUserSubdocument(fbHandles.db, cloudUser.uid, "expenses", id, queueRef.current, !simulatedOffline);
      }
    },
    [state.expenses, commitLocalState, fbHandles, cloudUser, simulatedOffline],
  );

  const undoLastDelete = useCallback(async () => {
    const item = deletedUndoStack[0];
    if (!item) return;
    setDeletedUndoStack((s) => s.slice(1));
    if (item.kind === "income") {
      commitLocalState(
        (prev) => ({ ...prev, incomes: [item.record, ...prev.incomes] }),
        "Restored income record",
      );
      if (fbHandles && cloudUser) {
        await upsertUserSubdocument(fbHandles.db, cloudUser.uid, "income", item.record, queueRef.current, !simulatedOffline);
      }
    } else {
      commitLocalState(
        (prev) => ({ ...prev, expenses: [item.record, ...prev.expenses] }),
        "Restored expense record",
      );
      if (fbHandles && cloudUser) {
        await upsertUserSubdocument(fbHandles.db, cloudUser.uid, "expenses", item.record, queueRef.current, !simulatedOffline);
      }
    }
  }, [deletedUndoStack, commitLocalState, fbHandles, cloudUser, simulatedOffline]);

  const addObligation = useCallback(
    async (
      input: Omit<
        ObligationRecord,
        "id" | "uid" | "revision" | "idempotencyKey" | "sourceDevice" | "clientUpdatedAt" | "schemaVersion"
      >,
    ) => {
      const id = createIdempotencyKey("ob");
      const rec: ObligationRecord = {
        ...input,
        id,
        uid: cloudUser?.uid ?? state.profile.uid,
        revision: 1,
        idempotencyKey: id,
        sourceDevice: "web",
        clientUpdatedAt: new Date().toISOString(),
        schemaVersion: "1.0.0",
      };
      commitLocalState(
        (prev) => ({ ...prev, obligations: [rec, ...prev.obligations] }),
        `Added obligation (${rec.lenderLabel})`,
      );
      if (fbHandles && cloudUser) {
        await upsertUserSubdocument(fbHandles.db, cloudUser.uid, "obligations", rec, queueRef.current, !simulatedOffline);
      }
    },
    [cloudUser, state.profile.uid, commitLocalState, fbHandles, simulatedOffline],
  );

  const createBudget = useCallback(
    async (
      input: Omit<
        BudgetPlan,
        "id" | "uid" | "revision" | "idempotencyKey" | "sourceDevice" | "clientUpdatedAt" | "schemaVersion"
      >,
    ) => {
      const id = createIdempotencyKey("bdg");
      const budget: BudgetPlan = {
        ...input,
        id,
        uid: cloudUser?.uid ?? state.profile.uid,
        revision: 1,
        idempotencyKey: id,
        sourceDevice: "web",
        clientUpdatedAt: new Date().toISOString(),
        schemaVersion: "1.0.0",
      };
      commitLocalState((prev) => ({ ...prev, budgets: [budget, ...prev.budgets] }), `Created budget: ${budget.title}`);
      if (fbHandles && cloudUser) {
        await upsertUserSubdocument(fbHandles.db, cloudUser.uid, "budgets", budget, queueRef.current, !simulatedOffline);
      }
    },
    [cloudUser, state.profile.uid, commitLocalState, fbHandles, simulatedOffline],
  );

  const deleteBudget = useCallback(
    async (id: string) => {
      commitLocalState((prev) => ({ ...prev, budgets: prev.budgets.filter((b) => b.id !== id) }), "Removed budget");
      if (fbHandles && cloudUser) {
        await deleteUserSubdocument(fbHandles.db, cloudUser.uid, "budgets", id, queueRef.current, !simulatedOffline);
      }
    },
    [commitLocalState, fbHandles, cloudUser, simulatedOffline],
  );

  const applyAdaptiveSuggestedBudgets = useCallback(async () => {
    const suggested = buildSuggestedAdaptiveBudgets(cloudUser?.uid ?? state.profile.uid, assessment);
    commitLocalState((prev) => ({ ...prev, budgets: suggested }), "Applied conservative adaptive budgets");
    if (fbHandles && cloudUser) {
      await Promise.all(
        suggested.map((b) => upsertUserSubdocument(fbHandles.db, cloudUser.uid, "budgets", b, queueRef.current, !simulatedOffline)),
      );
    }
  }, [cloudUser, state.profile.uid, assessment, commitLocalState, fbHandles, simulatedOffline]);

  const createSavingsGoal = useCallback(
    async (title: string, category: SavingsGoal["category"], targetAmountPaise: Paise) => {
      const id = createIdempotencyKey("goal");
      const goal: SavingsGoal = {
        id,
        uid: cloudUser?.uid ?? state.profile.uid,
        title,
        category,
        targetAmountPaise,
        currentAmountPaise: 0,
        monthlyTargetContributionPaise: Math.round(targetAmountPaise / 6),
        contributions: [],
        revision: 1,
        idempotencyKey: id,
        sourceDevice: "web",
        clientUpdatedAt: new Date().toISOString(),
        schemaVersion: "1.0.0",
      };
      commitLocalState((prev) => ({ ...prev, savingsGoals: [goal, ...prev.savingsGoals] }), `Created goal: ${title}`);
      if (fbHandles && cloudUser) {
        await upsertUserSubdocument(fbHandles.db, cloudUser.uid, "savingsGoals", goal, queueRef.current, !simulatedOffline);
      }
    },
    [cloudUser, state.profile.uid, commitLocalState, fbHandles, simulatedOffline],
  );

  const contributeSavingsGoal = useCallback(
    async (goalId: string, amountPaise: Paise, note?: string) => {
      let updatedGoal: SavingsGoal | null = null;
      commitLocalState(
        (prev) => ({
          ...prev,
          profile: {
            ...prev.profile,
            emergencyFundBalancePaise: prev.profile.emergencyFundBalancePaise + amountPaise,
          },
          savingsGoals: prev.savingsGoals.map((g) => {
            if (g.id !== goalId) return g;
            updatedGoal = {
              ...g,
              currentAmountPaise: g.currentAmountPaise + amountPaise,
              contributions: [{ id: createIdempotencyKey("c"), date: getTodayIST(), amountPaise, note }, ...g.contributions],
              revision: g.revision + 1,
              clientUpdatedAt: new Date().toISOString(),
            };
            return updatedGoal;
          }),
        }),
        "Added savings contribution",
      );
      if (fbHandles && cloudUser && updatedGoal) {
        await upsertUserSubdocument(fbHandles.db, cloudUser.uid, "savingsGoals", updatedGoal, queueRef.current, !simulatedOffline);
      }
    },
    [commitLocalState, fbHandles, cloudUser, simulatedOffline],
  );

  const saveFinancialPlan = useCallback(
    (plan: Omit<SavedFinancialPlan, "id" | "createdAt">) => {
      commitExtras((prev) => ({
        ...prev,
        savedPlans: [{ ...plan, id: createIdempotencyKey("plan"), createdAt: new Date().toISOString() }, ...prev.savedPlans],
      }));
    },
    [commitExtras],
  );

  const saveTwinScenario = useCallback(
    (name: string, levers: Record<string, unknown>) => {
      commitExtras((prev) => ({
        ...prev,
        savedTwinScenarios: [
          { id: createIdempotencyKey("twin"), name, levers, createdAt: new Date().toISOString() },
          ...prev.savedTwinScenarios,
        ],
      }));
    },
    [commitExtras],
  );

  const grantMockConsent = useCallback(
    async (input: {
      institutionId: string;
      institutionName: string;
      accountMaskedNumbers: string[];
      dataScopes: MockConsentRecord["dataScopes"];
      purpose: string;
      expiryDays: number;
    }): Promise<MockConsentRecord> => {
      const id = createIdempotencyKey("consent");
      const today = getTodayIST();
      const expiresAt = new Date(Date.now() + input.expiryDays * 86_400_000).toISOString();
      const consent: MockConsentRecord = {
        id,
        uid: cloudUser?.uid ?? state.profile.uid,
        institutionId: input.institutionId,
        institutionName: input.institutionName,
        accountMaskedNumbers: input.accountMaskedNumbers,
        dataScopes: input.dataScopes,
        purpose: input.purpose,
        dateRangeStart: today,
        dateRangeEnd: today,
        expiresAt,
        status: "active",
        consentReceiptHash: fnv1aHash(`${id}|${input.institutionId}|${expiresAt}`),
        importedRecordCount: 4,
        lastSyncedAt: new Date().toISOString(),
        revision: 1,
        idempotencyKey: id,
        sourceDevice: "web",
        clientUpdatedAt: new Date().toISOString(),
        schemaVersion: "1.0.0",
      };

      const syntheticPayouts: IncomeRecord[] = [0, 7, 14, 21].map((_, idx) => ({
        id: `${id}_inc_${idx}`,
        uid: consent.uid,
        date: today,
        amountPaise: 380_000 + idx * 45_000,
        sourceType: "delivery_payout",
        sourceName: `${input.institutionName} Simulated Feed`,
        description: `Simulated connection batch #${idx + 1}`,
        isRecurring: false,
        isReimbursementOrTransfer: false,
        consentId: id,
        classifierConfidence: 0.97,
        revision: 1,
        idempotencyKey: `${id}_inc_${idx}`,
        sourceDevice: "web",
        clientUpdatedAt: new Date().toISOString(),
        schemaVersion: "1.0.0",
      }));

      commitLocalState(
        (prev) => ({
          ...prev,
          profile: { ...prev.profile, dataRevision: prev.profile.dataRevision + 1 },
          consents: [consent, ...prev.consents],
          incomes: [...syntheticPayouts, ...prev.incomes],
        }),
        `Simulated connection approved (${input.institutionName})`,
      );
      if (fbHandles && cloudUser) {
        await upsertUserSubdocument(fbHandles.db, cloudUser.uid, "consents", consent, queueRef.current, !simulatedOffline);
      }
      return consent;
    },
    [cloudUser, state.profile.uid, commitLocalState, fbHandles, simulatedOffline],
  );

  const revokeMockConsent = useCallback(
    async (consentId: string, purgeImported: boolean) => {
      commitLocalState(
        (prev) => ({
          ...prev,
          profile: { ...prev.profile, dataRevision: prev.profile.dataRevision + 1 },
          consents: prev.consents.map((c) => (c.id === consentId ? { ...c, status: "revoked" } : c)),
          incomes: purgeImported ? prev.incomes.filter((i) => i.consentId !== consentId) : prev.incomes,
          expenses: purgeImported ? prev.expenses.filter((e) => e.consentId !== consentId) : prev.expenses,
        }),
        purgeImported ? "Revoked connection and removed imported records" : "Revoked simulated connection",
      );
    },
    [commitLocalState],
  );

  const submitFeedback = useCallback(
    async (input: Omit<UserFeedbackItem, "id" | "uid" | "status" | "createdAt">) => {
      const item: UserFeedbackItem = {
        id: createIdempotencyKey("fb"),
        uid: cloudUser?.uid ?? state.profile.uid,
        ...input,
        status: "submitted",
        createdAt: new Date().toISOString(),
      };
      commitExtras((prev) => ({ ...prev, feedbackItems: [item, ...prev.feedbackItems] }));
      if (fbHandles && cloudUser) {
        try {
          const fns = getFunctions(fbHandles.app, "asia-south1");
          const fn = httpsCallable(fns, "submitUserFeedback");
          await fn(input);
        } catch {
          // Recorded locally if cloud functions are not deployed
        }
      }
    },
    [cloudUser, state.profile.uid, commitExtras, fbHandles],
  );

  // Auth & Linking Implementations
  const signInEmail = useCallback(
    async (email: string, password: string) => {
      if (!fbHandles) throw new Error("Firebase is not configured in this environment.");
      await signInWithEmailAndPassword(fbHandles.auth, email, password);
    },
    [fbHandles],
  );

  const registerEmail = useCallback(
    async (email: string, password: string, displayName: string) => {
      if (!fbHandles) throw new Error("Firebase is not configured in this environment.");
      const cred = await createUserWithEmailAndPassword(fbHandles.auth, email, password);
      const blank = buildBlankState(cred.user.uid, displayName);
      blank.profile.email = email;
      await setDoc(doc(fbHandles.db, "users", cred.user.uid), blank.profile);
      try {
        await sendEmailVerification(cred.user);
      } catch {
        // Non-fatal
      }
    },
    [fbHandles],
  );

  const sendEmailMagicLink = useCallback(
    async (email: string) => {
      if (!fbHandles) throw new Error("Firebase is not configured.");
      const actionCodeSettings = {
        url: typeof window !== "undefined" ? `${window.location.origin}/auth` : "https://flexicredit-x.web.app/auth",
        handleCodeInApp: true,
      };
      await sendSignInLinkToEmail(fbHandles.auth, email, actionCodeSettings);
      if (typeof window !== "undefined") {
        window.localStorage.setItem("flexicredit_email_for_signin", email);
      }
    },
    [fbHandles],
  );

  const completeEmailMagicLinkIfPresent = useCallback(
    async (email: string) => {
      if (!fbHandles || typeof window === "undefined") return false;
      if (!isSignInWithEmailLink(fbHandles.auth, window.location.href)) return false;
      await signInWithEmailLink(fbHandles.auth, email, window.location.href);
      return true;
    },
    [fbHandles],
  );

  const signInGoogle = useCallback(
    async (selectAccount = true) => {
      if (!fbHandles) throw new Error("Firebase is not configured in this environment.");
      const provider = new GoogleAuthProvider();
      if (selectAccount) {
        provider.setCustomParameters({ prompt: "select_account" });
      }
      await signInWithPopup(fbHandles.auth, provider);
    },
    [fbHandles],
  );

  const getOrInitRecaptcha = useCallback(
    (containerId: string) => {
      if (!fbHandles) throw new Error("Firebase is not configured.");
      if (recaptchaRef.current) {
        try {
          recaptchaRef.current.clear();
        } catch {
          // Ignore
        }
      }
      const verifier = new RecaptchaVerifier(fbHandles.auth, containerId, { size: "invisible" });
      recaptchaRef.current = verifier;
      return verifier;
    },
    [fbHandles],
  );

  const sendSmsOtp = useCallback(
    async (e164Phone: string, containerId: string) => {
      if (!fbHandles) throw new Error("Firebase Phone Authentication is not configured.");
      const verifier = getOrInitRecaptcha(containerId);
      return signInWithPhoneNumber(fbHandles.auth, e164Phone, verifier);
    },
    [fbHandles, getOrInitRecaptcha],
  );

  const verifySmsOtp = useCallback(async (confirmation: ConfirmationResult, code: string) => {
    await confirmation.confirm(code);
  }, []);

  const requestWhatsAppOtp = useCallback(
    async (e164Phone: string) => {
      if (!fbHandles || !whatsAppOtpEnabled) {
        throw new Error(
          "WhatsApp OTP is not configured on this deployment. Please verify using SMS, Google, or Email.",
        );
      }
      const fns = getFunctions(fbHandles.app, "asia-south1");
      const fn = httpsCallable<{ phoneE164: string; consentAccepted: true }, { resendCooldownSeconds: number }>(
        fns,
        "requestWhatsAppOtp",
      );
      const res = await fn({ phoneE164: e164Phone, consentAccepted: true });
      return res.data;
    },
    [fbHandles, whatsAppOtpEnabled],
  );

  const verifyWhatsAppOtp = useCallback(
    async (e164Phone: string, code: string) => {
      if (!fbHandles || !whatsAppOtpEnabled) {
        throw new Error("WhatsApp OTP is not configured on this deployment.");
      }
      const fns = getFunctions(fbHandles.app, "asia-south1");
      const fn = httpsCallable<{ phoneE164: string; code: string }, { customToken: string }>(
        fns,
        "verifyWhatsAppOtp",
      );
      const res = await fn({ phoneE164: e164Phone, code });
      await signInWithCustomToken(fbHandles.auth, res.data.customToken);
    },
    [fbHandles, whatsAppOtpEnabled],
  );

  const linkGoogleAccount = useCallback(async () => {
    if (!fbHandles || !fbHandles.auth.currentUser) throw new Error("Sign in first to link an account.");
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    await linkWithPopup(fbHandles.auth.currentUser, provider);
    setCloudUser({ ...fbHandles.auth.currentUser });
  }, [fbHandles]);

  const linkEmailPasswordAccount = useCallback(
    async (email: string, password: string) => {
      if (!fbHandles || !fbHandles.auth.currentUser) throw new Error("Sign in first to link an email.");
      const cred = EmailAuthProvider.credential(email, password);
      await linkWithCredential(fbHandles.auth.currentUser, cred);
      setCloudUser({ ...fbHandles.auth.currentUser });
    },
    [fbHandles],
  );

  const linkPhoneSmsAccount = useCallback(
    async (e164Phone: string, containerId: string) => {
      if (!fbHandles || !fbHandles.auth.currentUser) throw new Error("Sign in first to link a mobile number.");
      const verifier = getOrInitRecaptcha(containerId);
      return linkWithPhoneNumber(fbHandles.auth.currentUser, e164Phone, verifier);
    },
    [fbHandles, getOrInitRecaptcha],
  );

  const unlinkAuthProvider = useCallback(
    async (providerId: string) => {
      if (!fbHandles || !fbHandles.auth.currentUser) throw new Error("Not signed in.");
      if (fbHandles.auth.currentUser.providerData.length <= 1) {
        throw new Error("Keep at least one active sign-in method before unlinking.");
      }
      await unlink(fbHandles.auth.currentUser, providerId);
      setCloudUser({ ...fbHandles.auth.currentUser });
    },
    [fbHandles],
  );

  const changeAccountPassword = useCallback(
    async (newPassword: string) => {
      if (!fbHandles || !fbHandles.auth.currentUser) throw new Error("Not signed in.");
      await updatePassword(fbHandles.auth.currentUser, newPassword);
    },
    [fbHandles],
  );

  const sendVerificationEmail = useCallback(async () => {
    if (!fbHandles || !fbHandles.auth.currentUser) throw new Error("Not signed in.");
    await sendEmailVerification(fbHandles.auth.currentUser);
  }, [fbHandles]);

  const revokeAllSessions = useCallback(async () => {
    if (!fbHandles || !fbHandles.auth.currentUser) throw new Error("Not signed in.");
    const fns = getFunctions(fbHandles.app, "asia-south1");
    const fn = httpsCallable(fns, "revokeUserSessions");
    await fn({});
    await signOut(fbHandles.auth);
  }, [fbHandles]);

  const deleteCurrentAccount = useCallback(async () => {
    if (!fbHandles || !fbHandles.auth.currentUser) {
      await startBlankSyntheticWorkspace("Guest");
      return;
    }
    await deleteUser(fbHandles.auth.currentUser);
  }, [fbHandles, startBlankSyntheticWorkspace]);

  const resetPassword = useCallback(
    async (email: string) => {
      if (!fbHandles) throw new Error("Firebase is not configured.");
      await sendPasswordResetEmail(fbHandles.auth, email);
    },
    [fbHandles],
  );

  const businessSummary = useMemo(
    () => computeBusinessProfitLoss(state.incomes, state.expenses, state.businessInvoices),
    [state.incomes, state.expenses, state.businessInvoices],
  );

  const subscriptionSummary = useMemo(
    () => detectRecurringSubscriptions(state.expenses, extras.confirmedSubKeys, extras.ignoredSubKeys),
    [state.expenses, extras.confirmedSubKeys, extras.ignoredSubKeys],
  );

  const wrappedMonthly = useMemo(
    () => generateWrappedReview(state.incomes, state.expenses, state.savingsGoals, assessment, "monthly"),
    [state.incomes, state.expenses, state.savingsGoals, assessment],
  );

  const wrappedAnnual = useMemo(
    () => generateWrappedReview(state.incomes, state.expenses, state.savingsGoals, assessment, "annual"),
    [state.incomes, state.expenses, state.savingsGoals, assessment],
  );

  const addBusinessInvoice = useCallback(
    async (
      input: Omit<
        BusinessInvoiceRecord,
        "id" | "uid" | "revision" | "idempotencyKey" | "sourceDevice" | "clientUpdatedAt" | "schemaVersion"
      >,
    ) => {
      const id = createIdempotencyKey("inv");
      const rec: BusinessInvoiceRecord = {
        ...input,
        id,
        uid: cloudUser?.uid ?? state.profile.uid,
        revision: 1,
        idempotencyKey: id,
        sourceDevice: "web",
        clientUpdatedAt: new Date().toISOString(),
        schemaVersion: "4.0",
      };
      commitLocalState(
        (prev) => ({ ...prev, businessInvoices: [rec, ...prev.businessInvoices] }),
        `Added synthetic invoice ${rec.invoiceNumber}`,
      );
      if (fbHandles && cloudUser) {
        await upsertUserSubdocument(fbHandles.db, cloudUser.uid, "businessInvoices", rec, queueRef.current, !simulatedOffline);
      }
    },
    [cloudUser, state.profile.uid, commitLocalState, fbHandles, simulatedOffline],
  );

  const updateBusinessInvoiceStatus = useCallback(
    async (id: string, status: BusinessInvoiceRecord["status"]) => {
      let target: BusinessInvoiceRecord | null = null;
      commitLocalState(
        (prev) => ({
          ...prev,
          businessInvoices: prev.businessInvoices.map((inv) => {
            if (inv.id !== id) return inv;
            target = { ...inv, status, revision: inv.revision + 1, clientUpdatedAt: new Date().toISOString() };
            return target;
          }),
        }),
        `Updated invoice status to ${status}`,
      );
      if (fbHandles && cloudUser && target) {
        await upsertUserSubdocument(fbHandles.db, cloudUser.uid, "businessInvoices", target, queueRef.current, !simulatedOffline);
      }
    },
    [commitLocalState, fbHandles, cloudUser, simulatedOffline],
  );

  const addVaultDocument = useCallback(
    async (
      input: Omit<
        VaultDocumentRecord,
        "id" | "uid" | "revision" | "idempotencyKey" | "sourceDevice" | "clientUpdatedAt" | "schemaVersion"
      >,
    ) => {
      const id = createIdempotencyKey("doc");
      const rec: VaultDocumentRecord = {
        ...input,
        id,
        uid: cloudUser?.uid ?? state.profile.uid,
        revision: 1,
        idempotencyKey: id,
        sourceDevice: "web",
        clientUpdatedAt: new Date().toISOString(),
        schemaVersion: "4.0",
      };
      commitLocalState(
        (prev) => ({ ...prev, vaultDocuments: [rec, ...prev.vaultDocuments] }),
        `Added Vault document: ${rec.title}`,
      );
      if (fbHandles && cloudUser) {
        await upsertUserSubdocument(fbHandles.db, cloudUser.uid, "vaultDocuments", rec, queueRef.current, !simulatedOffline);
      }
    },
    [cloudUser, state.profile.uid, commitLocalState, fbHandles, simulatedOffline],
  );

  const deleteVaultDocument = useCallback(
    async (id: string) => {
      commitLocalState(
        (prev) => ({ ...prev, vaultDocuments: prev.vaultDocuments.filter((d) => d.id !== id) }),
        "Removed document from Vault",
      );
      if (fbHandles && cloudUser) {
        await deleteUserSubdocument(fbHandles.db, cloudUser.uid, "vaultDocuments", id, queueRef.current, !simulatedOffline);
      }
    },
    [commitLocalState, fbHandles, cloudUser, simulatedOffline],
  );

  const createFamilyWorkspace = useCallback(
    (name: string): FamilyWorkspace => {
      const uid = cloudUser?.uid ?? state.profile.uid;
      const ws: FamilyWorkspace = {
        id: createIdempotencyKey("fam"),
        name: name.trim() || "Household Workspace",
        ownerUid: uid,
        memberUids: [uid],
        members: {
          [uid]: {
            uid,
            displayName: state.profile.displayName,
            ...(state.profile.email ? { email: state.profile.email } : {}),
            role: "owner",
            joinedAt: new Date().toISOString(),
          },
        },
        sharedGoals: [
          {
            id: createIdempotencyKey("fg"),
            title: "Shared Household Emergency Cushion",
            targetPaise: 5_000_000,
            savedPaise: 1_200_000,
            targetDate: "2027-06-01",
          },
        ],
        sharedBudgets: [
          {
            id: createIdempotencyKey("fb"),
            title: "Household Groceries & Utilities",
            monthlyLimitPaise: 1_200_000,
            spentPaise: 640_000,
          },
        ],
        invites: [],
        updatedAt: new Date().toISOString(),
      };
      commitExtras((prev) => ({ ...prev, familyWorkspaces: [ws, ...prev.familyWorkspaces] }));
      if (fbHandles && cloudUser) {
        void saveFamilyWorkspaceCloud(fbHandles.db, ws).catch(() => undefined);
      }
      return ws;
    },
    [cloudUser, fbHandles, state.profile.uid, state.profile.displayName, state.profile.email, commitExtras],
  );

  const createFamilyInvite = useCallback(
    (workspaceId: string, role: "editor" | "viewer", invitedEmail?: string): FamilyInvite | null => {
      const code = `FX-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
      const invite: FamilyInvite = {
        id: createIdempotencyKey("invt"),
        code,
        role,
        ...(invitedEmail ? { invitedEmail } : {}),
        expiresAt: new Date(Date.now() + 7 * 86400 * 1000).toISOString(),
        status: "pending",
      };
      let updatedWs: FamilyWorkspace | null = null;
      commitExtras((prev) => ({
        ...prev,
        familyWorkspaces: prev.familyWorkspaces.map((w) => {
          if (w.id !== workspaceId) return w;
          updatedWs = { ...w, invites: [invite, ...w.invites], updatedAt: new Date().toISOString() };
          return updatedWs;
        }),
      }));
      if (fbHandles && cloudUser && updatedWs) {
        void registerFamilyInviteCloud(fbHandles.db, updatedWs, invite).catch(() => undefined);
      }
      return updatedWs ? invite : null;
    },
    [commitExtras, fbHandles, cloudUser],
  );

  const acceptFamilyInviteCode = useCallback(
    (code: string): boolean => {
      const uid = cloudUser?.uid ?? state.profile.uid;
      if (fbHandles && cloudUser) {
        void acceptFamilyInviteCloud(fbHandles.db, code, {
          uid,
          displayName: state.profile.displayName,
          email: state.profile.email,
        });
        return true;
      }
      let matched = false;
      commitExtras((prev) => ({
        ...prev,
        familyWorkspaces: prev.familyWorkspaces.map((w) => {
          const inv = w.invites.find((i) => i.code === code.trim().toUpperCase() && i.status === "pending");
          if (!inv) return w;
          if (Date.parse(inv.expiresAt) < Date.now()) return w;
          matched = true;
          return {
            ...w,
            invites: w.invites.map((i) => (i.id === inv.id ? { ...i, status: "accepted" } : i)),
            members: {
              ...w.members,
              [uid]: {
                uid,
                displayName: state.profile.displayName,
                ...(state.profile.email ? { email: state.profile.email } : {}),
                role: inv.role,
                joinedAt: new Date().toISOString(),
              },
            },
            updatedAt: new Date().toISOString(),
          };
        }),
      }));
      return matched;
    },
    [cloudUser, fbHandles, state.profile.uid, state.profile.displayName, state.profile.email, commitExtras],
  );

  const logout = useCallback(async () => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(LOCAL_STATE_KEY);
      window.localStorage.removeItem(LOCAL_EXTRAS_KEY);
    }
    if (fbHandles && cloudUser) {
      await signOut(fbHandles.auth);
    }
    setExtras(DEFAULT_EXTRAS);
    setState(buildDefaultState());
  }, [fbHandles, cloudUser]);

  const value: FlexiStoreContextValue = {
    ready,
    firebaseConfigured,
    whatsAppOtpEnabled,
    cloudUser,
    authMode: fbHandles && cloudUser ? "firebase_cloud" : "sample_sandbox",
    linkedProviders,
    state: effectiveState,
    extras,
    assessment,
    budgetProgress,
    briefDaily,
    briefWeekly,
    briefMonthly,
    stressRadarAlerts,
    forecast30,
    syncHealth,
    simulatedOffline,
    setSimulatedOffline,
    toggleHideBalances: () => commitExtras((p) => ({ ...p, hideBalances: !p.hideBalances })),
    language: state.profile.preferredLanguage,
    setLanguage: (lang) => void updateProfile({ preferredLanguage: lang }),
    interfaceMode: state.profile.interfaceMode,
    setInterfaceMode: (mode) => void updateProfile({ interfaceMode: mode }),
    themeId,
    appearanceMode,
    resolvedPalette,
    setTheme: (nextTheme) => void updateProfile({ themeId: nextTheme }),
    setAppearanceMode: (nextMode) => void updateProfile({ appearanceMode: nextMode }),
    workspaceScope,
    setWorkspaceScope: (scope) => void updateProfile({ workspaceScope: scope }),
    businessSummary,
    subscriptionSummary,
    wrappedMonthly,
    wrappedAnnual,
    updateStudioPreferences: (patch) =>
      commitExtras((prev) => ({
        ...prev,
        studioPreferences: { ...prev.studioPreferences, ...patch },
      })),
    resetStudioPreferences: () =>
      commitExtras((prev) => ({
        ...prev,
        studioPreferences: DEFAULT_STUDIO_PREFS,
      })),
    addBusinessInvoice,
    updateBusinessInvoiceStatus,
    addVaultDocument,
    deleteVaultDocument,
    confirmSubscription: (key) =>
      commitExtras((prev) => ({
        ...prev,
        confirmedSubKeys: Array.from(new Set([...prev.confirmedSubKeys, key])),
        ignoredSubKeys: prev.ignoredSubKeys.filter((k) => k !== key),
      })),
    ignoreSubscription: (key) =>
      commitExtras((prev) => ({
        ...prev,
        ignoredSubKeys: Array.from(new Set([...prev.ignoredSubKeys, key])),
      })),
    createFamilyWorkspace,
    createFamilyInvite,
    acceptFamilyInviteCode,
    updateFamilyMemberRole: (workspaceId, memberUid, role) =>
      commitExtras((prev) => ({
        ...prev,
        familyWorkspaces: prev.familyWorkspaces.map((w) => {
          if (w.id !== workspaceId || !w.members[memberUid] || memberUid === w.ownerUid) return w;
          const updated: FamilyWorkspace = {
            ...w,
            members: {
              ...w.members,
              [memberUid]: { ...w.members[memberUid], role },
            },
            updatedAt: new Date().toISOString(),
          };
          if (fbHandles && cloudUser) void saveFamilyWorkspaceCloud(fbHandles.db, updated).catch(() => undefined);
          return updated;
        }),
      })),
    removeFamilyMember: (workspaceId, memberUid) =>
      commitExtras((prev) => ({
        ...prev,
        familyWorkspaces: prev.familyWorkspaces.map((w) => {
          if (w.id !== workspaceId || memberUid === w.ownerUid) return w;
          const nextMembers = { ...w.members };
          delete nextMembers[memberUid];
          const updated: FamilyWorkspace = {
            ...w,
            memberUids: Object.keys(nextMembers),
            members: nextMembers,
            updatedAt: new Date().toISOString(),
          };
          if (fbHandles && cloudUser) void saveFamilyWorkspaceCloud(fbHandles.db, updated).catch(() => undefined);
          return updated;
        }),
      })),
    addFamilySharedGoal: (workspaceId, title, targetPaise) =>
      commitExtras((prev) => ({
        ...prev,
        familyWorkspaces: prev.familyWorkspaces.map((w) => {
          if (w.id !== workspaceId) return w;
          const updated: FamilyWorkspace = {
            ...w,
            sharedGoals: [
              {
                id: createIdempotencyKey("fg"),
                title,
                targetPaise,
                savedPaise: 0,
                targetDate: "2027-09-01",
              },
              ...w.sharedGoals,
            ],
            updatedAt: new Date().toISOString(),
          };
          if (fbHandles && cloudUser) void saveFamilyWorkspaceCloud(fbHandles.db, updated).catch(() => undefined);
          return updated;
        }),
      })),
    addFamilySharedBudget: (workspaceId, title, monthlyLimitPaise) =>
      commitExtras((prev) => ({
        ...prev,
        familyWorkspaces: prev.familyWorkspaces.map((w) => {
          if (w.id !== workspaceId) return w;
          const updated: FamilyWorkspace = {
            ...w,
            sharedBudgets: [
              { id: createIdempotencyKey("fb"), title, monthlyLimitPaise, spentPaise: 0 },
              ...w.sharedBudgets,
            ],
            updatedAt: new Date().toISOString(),
          };
          if (fbHandles && cloudUser) void saveFamilyWorkspaceCloud(fbHandles.db, updated).catch(() => undefined);
          return updated;
        }),
      })),
    completeLearnLesson: (lessonId) =>
      commitExtras((prev) => ({
        ...prev,
        completedLearnIds: Array.from(new Set([...prev.completedLearnIds, lessonId])),
      })),
    loadSampleProfile,
    startBlankSyntheticWorkspace,
    updateProfile,
    addIncome,
    updateIncome,
    deleteIncome,
    addExpense,
    updateExpense,
    deleteExpense,
    undoLastDelete,
    hasUndoableDelete: deletedUndoStack.length > 0,
    addObligation,
    createBudget,
    deleteBudget,
    applyAdaptiveSuggestedBudgets,
    contributeSavingsGoal,
    createSavingsGoal,
    saveFinancialPlan,
    saveTwinScenario,
    grantMockConsent,
    revokeMockConsent,
    submitFeedback,
    markNotificationRead: (id) =>
      commitLocalState(
        (prev) => ({
          ...prev,
          notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
        }),
        "Marked notification read",
      ),
    markAllNotificationsRead: () =>
      commitLocalState(
        (prev) => ({
          ...prev,
          notifications: prev.notifications.map((n) => ({ ...n, read: true })),
        }),
        "Marked all notifications read",
      ),
    dismissNotification: (id) =>
      commitLocalState(
        (prev) => ({
          ...prev,
          notifications: prev.notifications.map((n) => (n.id === id ? { ...n, dismissed: true } : n)),
        }),
        "Dismissed notification",
      ),
    updateSecurityPrefs: (patch) =>
      commitExtras((prev) => ({
        ...prev,
        securityPrefs: { ...prev.securityPrefs, ...patch },
      })),
    signInEmail,
    registerEmail,
    sendEmailMagicLink,
    completeEmailMagicLinkIfPresent,
    signInGoogle,
    sendSmsOtp,
    verifySmsOtp,
    requestWhatsAppOtp,
    verifyWhatsAppOtp,
    linkGoogleAccount,
    linkEmailPasswordAccount,
    linkPhoneSmsAccount,
    unlinkAuthProvider,
    changeAccountPassword,
    sendVerificationEmail,
    revokeAllSessions,
    deleteCurrentAccount,
    resetPassword,
    logout,
  };

  return <FlexiStoreContext.Provider value={value}>{children}</FlexiStoreContext.Provider>;
}

export function useFlexiStore(): FlexiStoreContextValue {
  const ctx = useContext(FlexiStoreContext);
  if (!ctx) throw new Error("useFlexiStore must be used inside FlexiStoreProvider");
  return ctx;
}
