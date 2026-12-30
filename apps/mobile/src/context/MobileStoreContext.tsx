import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, useColorScheme } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import type {
  AffordabilityAssessment,
  AppearanceMode,
  BudgetPlan,
  BudgetProgressItem,
  BusinessProfitLossSummary,
  ExpenseRecord,
  FinanceWorkspaceScope,
  FlexiBriefSummary,
  IncomeRecord,
  InterfaceMode,
  ObligationRecord,
  Paise,
  SavingsGoal,
  StressRadarAlert,
  SubscriptionPattern,
  SupportedLanguage,
  SyncHealthSnapshot,
  ThemeId,
  UserProfile,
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
import {
  deleteUserSubdocument,
  getFirebaseClient,
  hasValidFirebaseConfig,
  OfflineMutationQueue,
  subscribeUserWorkspace,
  upsertUserSubdocument,
  type StorageAdapter,
} from "@flexicredit/firebase-client";
import { createIdempotencyKey } from "@flexicredit/utilities";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User as FirebaseUser,
} from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";

declare const process: { env: Record<string, string | undefined> };

const MOBILE_STATE_KEY = "flexicredit_v3_mobile_state_v1";

const rnStorageAdapter: StorageAdapter = {
  getItem: (key) => AsyncStorage.getItem(key),
  setItem: (key, value) => AsyncStorage.setItem(key, value),
};

export interface MobileWorkspaceState {
  profile: UserProfile;
  incomes: IncomeRecord[];
  expenses: ExpenseRecord[];
  obligations: ObligationRecord[];
  savingsGoals: SavingsGoal[];
  budgets: BudgetPlan[];
}

function buildDefaultState(specId = "curated_volatile_delivery", uid?: string): MobileWorkspaceState {
  const spec = CURATED_DEMO_SPECS.find((s) => s.id === specId) ?? CURATED_DEMO_SPECS[0]!;
  const bundle = generateBundleFromSpec(spec, uid, 12);
  const initialAssessment = computeAffordabilityAssessment({
    profile: bundle.profile,
    incomes: bundle.incomes,
    expenses: bundle.expenses,
    obligations: bundle.obligations,
  });
  return {
    profile: bundle.profile,
    incomes: bundle.incomes,
    expenses: bundle.expenses,
    obligations: bundle.obligations,
    savingsGoals: bundle.savingsGoals,
    budgets: buildSuggestedAdaptiveBudgets(bundle.profile.uid, initialAssessment),
  };
}

interface MobileStoreContextValue {
  ready: boolean;
  firebaseConfigured: boolean;
  cloudUser: FirebaseUser | null;
  state: MobileWorkspaceState;
  assessment: AffordabilityAssessment;
  budgetProgress: BudgetProgressItem[];
  briefDaily: FlexiBriefSummary;
  briefWeekly: FlexiBriefSummary;
  briefMonthly: FlexiBriefSummary;
  businessSummary: BusinessProfitLossSummary;
  subscriptionSummary: {
    subscriptions: SubscriptionPattern[];
    totalMonthlyRecurringPaise: number;
    totalAnnualizedPaise: number;
  };
  wrappedMonthly: WrappedReviewSummary;
  alerts: StressRadarAlert[];
  syncHealth: SyncHealthSnapshot;
  offlineSimulated: boolean;
  setOfflineSimulated: (v: boolean) => void;
  hideBalances: boolean;
  toggleHideBalances: () => void;
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  interfaceMode: InterfaceMode;
  setInterfaceMode: (mode: InterfaceMode) => void;
  themeId: ThemeId;
  appearanceMode: AppearanceMode;
  resolvedPalette: ThemePalette;
  setTheme: (id: ThemeId) => void;
  setAppearanceMode: (mode: AppearanceMode) => void;
  workspaceScope: FinanceWorkspaceScope;
  setWorkspaceScope: (scope: FinanceWorkspaceScope) => void;
  lowPerformanceMode: boolean;
  setLowPerformanceMode: (v: boolean) => void;
  reduceMotion: boolean;
  androidWidgetShowBalances: boolean;
  setAndroidWidgetShowBalances: (v: boolean) => void;
  completedLearnIds: string[];
  completeLearnLesson: (id: string) => void;
  loadSampleProfile: (specId: string) => Promise<void>;
  refreshWorkspace: () => Promise<void>;
  addIncome: (input: { date: string; amountPaise: Paise; sourceName: string; description: string }) => Promise<void>;
  addExpense: (input: { date: string; amountPaise: Paise; category: ExpenseRecord["category"]; description: string }) => Promise<void>;
  deleteIncome: (id: string) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  applyAdaptiveBudgets: () => Promise<void>;
  signInEmail: (email: string, password: string) => Promise<void>;
  registerEmail: (email: string, password: string, displayName: string) => Promise<void>;
  logout: () => Promise<void>;
}

const MobileStoreContext = createContext<MobileStoreContextValue | null>(null);

export function MobileStoreProvider({ children }: { children: React.ReactNode }) {
  const firebaseOptions = useMemo(
    () => ({
      apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
      authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
      projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
      storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
      appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
    }),
    [],
  );

  const firebaseConfigured = hasValidFirebaseConfig(firebaseOptions);
  const [ready, setReady] = useState(false);
  const [cloudUser, setCloudUser] = useState<FirebaseUser | null>(null);
  const [state, setState] = useState<MobileWorkspaceState>(() => buildDefaultState());
  const [offlineSimulated, setOfflineSimulated] = useState(false);
  const [hideBalances, setHideBalances] = useState(false);
  const [syncHealth, setSyncHealth] = useState<SyncHealthSnapshot>({
    status: "synced",
    pendingCount: 0,
    lastSyncedAt: new Date().toISOString(),
    lastLatencyMs: null,
    lastOperationSummary: "Sample workspace ready",
    online: true,
  });

  const queueRef = useRef(new OfflineMutationQueue(rnStorageAdapter));

  const colorScheme = useColorScheme();
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduceMotion);
    return () => sub.remove();
  }, []);

  const fbHandles = useMemo(() => {
    if (!firebaseConfigured) return null;
    return getFirebaseClient({
      options: firebaseOptions,
      useEmulator: process.env.EXPO_PUBLIC_USE_FIREBASE_EMULATOR === "true",
      isBrowser: false,
    });
  }, [firebaseConfigured, firebaseOptions]);

  useEffect(() => {
    AsyncStorage.getItem(MOBILE_STATE_KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw) as MobileWorkspaceState;
          if (parsed?.profile?.uid && Array.isArray(parsed.incomes)) {
            setState({ ...parsed, budgets: Array.isArray(parsed.budgets) ? parsed.budgets : [] });
          }
        }
      })
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (!fbHandles) return;
    let unsubWs: (() => void) | null = null;
    const unsubAuth = onAuthStateChanged(fbHandles.auth, (user) => {
      setCloudUser(user);
      if (unsubWs) {
        unsubWs();
        unsubWs = null;
      }
      if (user) {
        unsubWs = subscribeUserWorkspace(
          fbHandles.db,
          user.uid,
          {
            onData: (partial) =>
              setState((prev) => ({
                ...prev,
                ...partial,
                profile: partial.profile ?? prev.profile,
                budgets: partial.budgets ?? prev.budgets,
              })),
            onSyncHealth: setSyncHealth,
            onError: () => setSyncHealth((prev) => ({ ...prev, status: "offline_pending" })),
          },
          () => !offlineSimulated,
          queueRef.current,
        );
      }
    });
    return () => {
      unsubAuth();
      if (unsubWs) unsubWs();
    };
  }, [fbHandles, offlineSimulated]);

  useEffect(() => {
    if (!offlineSimulated && fbHandles && cloudUser) {
      void queueRef.current.flush(fbHandles.db, cloudUser.uid);
    }
  }, [offlineSimulated, fbHandles, cloudUser]);

  const persistLocal = useCallback(
    (updater: (prev: MobileWorkspaceState) => MobileWorkspaceState, summary: string) => {
      setState((prev) => {
        const next = updater(prev);
        AsyncStorage.setItem(MOBILE_STATE_KEY, JSON.stringify(next)).catch(() => undefined);
        return next;
      });
      setSyncHealth((prev) => ({
        ...prev,
        status: offlineSimulated ? "offline_pending" : "synced",
        pendingCount: offlineSimulated ? prev.pendingCount + 1 : 0,
        lastSyncedAt: offlineSimulated ? prev.lastSyncedAt : new Date().toISOString(),
        lastOperationSummary: summary,
        online: !offlineSimulated,
      }));
    },
    [offlineSimulated],
  );

  const assessment = useMemo(
    () =>
      computeAffordabilityAssessment({
        profile: state.profile,
        incomes: state.incomes,
        expenses: state.expenses,
        obligations: state.obligations,
        computedBy: "client_budget_mode",
      }),
    [state],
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

  const businessSummary = useMemo(
    () => computeBusinessProfitLoss(state.incomes, state.expenses, []),
    [state.incomes, state.expenses],
  );

  const subscriptionSummary = useMemo(
    () => detectRecurringSubscriptions(state.expenses),
    [state.expenses],
  );

  const wrappedMonthly = useMemo(
    () => generateWrappedReview(state.incomes, state.expenses, state.savingsGoals, assessment, "monthly"),
    [state.incomes, state.expenses, state.savingsGoals, assessment],
  );

  const themeId: ThemeId = state.profile.themeId ?? "nordic-emerald";
  const appearanceMode: AppearanceMode = state.profile.appearanceMode ?? "light";
  const workspaceScope: FinanceWorkspaceScope = state.profile.workspaceScope ?? "combined";
  const lowPerformanceMode = Boolean(state.profile.lowPerformanceMode);
  const androidWidgetShowBalances = Boolean(state.profile.androidWidgetShowBalances);
  const completedLearnIds = state.profile.completedLearnIds ?? [];

  const resolvedPalette = useMemo(
    () => resolveThemePalette(themeId, appearanceMode, colorScheme === "dark"),
    [themeId, appearanceMode, colorScheme],
  );

  const updateProfilePrefs = useCallback(
    (patch: Partial<UserProfile>, summary: string) => {
      persistLocal((prev) => {
        const nextProf: UserProfile = {
          ...prev.profile,
          ...patch,
          revision: prev.profile.revision + 1,
          clientUpdatedAt: new Date().toISOString(),
        };
        if (fbHandles && cloudUser) {
          setDoc(doc(fbHandles.db, "users", cloudUser.uid), { ...patch, serverUpdatedAt: serverTimestamp() }, { merge: true }).catch(() => undefined);
        }
        return { ...prev, profile: nextProf };
      }, summary);
    },
    [persistLocal, fbHandles, cloudUser],
  );

  const refreshWorkspace = useCallback(async () => {
    await Haptics.selectionAsync().catch(() => undefined);
    setSyncHealth((prev) => ({
      ...prev,
      lastSyncedAt: new Date().toISOString(),
      lastOperationSummary: fbHandles && cloudUser ? "Refreshed Cloud Firestore listener" : "Refreshed local synthetic workspace",
    }));
  }, [fbHandles, cloudUser]);

  const alerts = useMemo(() => detectStressRadarAlerts(assessment), [assessment]);

  const loadSampleProfile = useCallback(
    async (specId: string) => {
      Haptics.selectionAsync().catch(() => undefined);
      const next = buildDefaultState(specId, cloudUser?.uid);
      persistLocal(() => next, `Loaded ${next.profile.displayName}`);
      if (fbHandles && cloudUser) {
        await setDoc(doc(fbHandles.db, "users", cloudUser.uid), {
          ...next.profile,
          serverUpdatedAt: serverTimestamp(),
        });
      }
    },
    [cloudUser, fbHandles, persistLocal],
  );

  const addIncome = useCallback(
    async (input: { date: string; amountPaise: Paise; sourceName: string; description: string }) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
      const id = createIdempotencyKey("mob_inc");
      const rec: IncomeRecord = {
        id,
        uid: cloudUser?.uid ?? state.profile.uid,
        date: input.date,
        amountPaise: input.amountPaise,
        sourceType: "delivery_payout",
        sourceName: input.sourceName,
        description: input.description,
        isRecurring: false,
        isReimbursementOrTransfer: false,
        revision: 1,
        idempotencyKey: id,
        sourceDevice: "mobile",
        clientUpdatedAt: new Date().toISOString(),
        schemaVersion: "1.0.0",
      };
      persistLocal(
        (prev) => ({
          ...prev,
          profile: { ...prev.profile, dataRevision: prev.profile.dataRevision + 1 },
          incomes: [rec, ...prev.incomes],
        }),
        `Added ₹${Math.round(input.amountPaise / 100)} income`,
      );
      if (fbHandles && cloudUser) {
        await upsertUserSubdocument(fbHandles.db, cloudUser.uid, "income", rec, queueRef.current, !offlineSimulated);
      }
    },
    [cloudUser, state.profile.uid, persistLocal, fbHandles, offlineSimulated],
  );

  const addExpense = useCallback(
    async (input: { date: string; amountPaise: Paise; category: ExpenseRecord["category"]; description: string }) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
      const id = createIdempotencyKey("mob_exp");
      const rec: ExpenseRecord = {
        id,
        uid: cloudUser?.uid ?? state.profile.uid,
        date: input.date,
        amountPaise: input.amountPaise,
        category: input.category,
        nature: input.category === "fuel" ? "business_cost" : "essential",
        description: input.description,
        isRecurring: false,
        revision: 1,
        idempotencyKey: id,
        sourceDevice: "mobile",
        clientUpdatedAt: new Date().toISOString(),
        schemaVersion: "1.0.0",
      };
      persistLocal(
        (prev) => ({
          ...prev,
          profile: { ...prev.profile, dataRevision: prev.profile.dataRevision + 1 },
          expenses: [rec, ...prev.expenses],
        }),
        `Added ₹${Math.round(input.amountPaise / 100)} expense`,
      );
      if (fbHandles && cloudUser) {
        await upsertUserSubdocument(fbHandles.db, cloudUser.uid, "expenses", rec, queueRef.current, !offlineSimulated);
      }
    },
    [cloudUser, state.profile.uid, persistLocal, fbHandles, offlineSimulated],
  );

  const deleteIncome = useCallback(
    async (id: string) => {
      persistLocal(
        (prev) => ({
          ...prev,
          profile: { ...prev.profile, dataRevision: prev.profile.dataRevision + 1 },
          incomes: prev.incomes.filter((i) => i.id !== id),
        }),
        "Deleted income",
      );
      if (fbHandles && cloudUser) {
        await deleteUserSubdocument(fbHandles.db, cloudUser.uid, "income", id, queueRef.current, !offlineSimulated);
      }
    },
    [persistLocal, fbHandles, cloudUser, offlineSimulated],
  );

  const deleteExpense = useCallback(
    async (id: string) => {
      persistLocal(
        (prev) => ({
          ...prev,
          profile: { ...prev.profile, dataRevision: prev.profile.dataRevision + 1 },
          expenses: prev.expenses.filter((e) => e.id !== id),
        }),
        "Deleted expense",
      );
      if (fbHandles && cloudUser) {
        await deleteUserSubdocument(fbHandles.db, cloudUser.uid, "expenses", id, queueRef.current, !offlineSimulated);
      }
    },
    [persistLocal, fbHandles, cloudUser, offlineSimulated],
  );

  const applyAdaptiveBudgets = useCallback(async () => {
    const suggested = buildSuggestedAdaptiveBudgets(cloudUser?.uid ?? state.profile.uid, assessment);
    persistLocal((prev) => ({ ...prev, budgets: suggested }), "Applied conservative budgets");
    if (fbHandles && cloudUser) {
      await Promise.all(
        suggested.map((b) => upsertUserSubdocument(fbHandles.db, cloudUser.uid, "budgets", b, queueRef.current, !offlineSimulated)),
      );
    }
  }, [cloudUser, state.profile.uid, assessment, persistLocal, fbHandles, offlineSimulated]);

  const signInEmail = useCallback(
    async (email: string, password: string) => {
      if (!fbHandles) throw new Error("Firebase keys not configured in EXPO_PUBLIC_FIREBASE_*");
      await signInWithEmailAndPassword(fbHandles.auth, email, password);
    },
    [fbHandles],
  );

  const registerEmail = useCallback(
    async (email: string, password: string, displayName: string) => {
      if (!fbHandles) throw new Error("Firebase keys not configured in EXPO_PUBLIC_FIREBASE_*");
      const cred = await createUserWithEmailAndPassword(fbHandles.auth, email, password);
      const profile = buildDefaultState("curated_volatile_delivery", cred.user.uid).profile;
      profile.displayName = displayName;
      profile.email = email;
      profile.isSyntheticDemo = false;
      await setDoc(doc(fbHandles.db, "users", cred.user.uid), profile);
    },
    [fbHandles],
  );

  const logout = useCallback(async () => {
    await AsyncStorage.removeItem(MOBILE_STATE_KEY);
    if (fbHandles && cloudUser) await signOut(fbHandles.auth);
    setState(buildDefaultState());
  }, [fbHandles, cloudUser]);

  return (
    <MobileStoreContext.Provider
      value={{
        ready,
        firebaseConfigured,
        cloudUser,
        state,
        assessment,
        budgetProgress,
        briefDaily,
        briefWeekly,
        briefMonthly,
        businessSummary,
        subscriptionSummary,
        wrappedMonthly,
        alerts,
        syncHealth,
        offlineSimulated,
        setOfflineSimulated,
        hideBalances,
        toggleHideBalances: () => setHideBalances((v) => !v),
        language: state.profile.preferredLanguage,
        setLanguage: (lang) => updateProfilePrefs({ preferredLanguage: lang }, `Language: ${lang}`),
        interfaceMode: state.profile.interfaceMode,
        setInterfaceMode: (mode) => updateProfilePrefs({ interfaceMode: mode }, `View: ${mode}`),
        themeId,
        appearanceMode,
        resolvedPalette,
        setTheme: (id) => updateProfilePrefs({ themeId: id }, `Theme: ${id}`),
        setAppearanceMode: (m) => updateProfilePrefs({ appearanceMode: m }, `Appearance: ${m}`),
        workspaceScope,
        setWorkspaceScope: (sc) => updateProfilePrefs({ workspaceScope: sc }, `Scope: ${sc}`),
        lowPerformanceMode,
        setLowPerformanceMode: (v) => updateProfilePrefs({ lowPerformanceMode: v }, `Low-perf: ${v}`),
        reduceMotion: reduceMotion || lowPerformanceMode,
        androidWidgetShowBalances,
        setAndroidWidgetShowBalances: (v) => updateProfilePrefs({ androidWidgetShowBalances: v }, `Widget privacy: ${v}`),
        completedLearnIds,
        completeLearnLesson: (id) =>
          updateProfilePrefs(
            { completedLearnIds: Array.from(new Set([...completedLearnIds, id])) },
            `Completed lesson ${id}`,
          ),
        loadSampleProfile,
        refreshWorkspace,
        addIncome,
        addExpense,
        deleteIncome,
        deleteExpense,
        applyAdaptiveBudgets,
        signInEmail,
        registerEmail,
        logout,
      }}
    >
      {children}
    </MobileStoreContext.Provider>
  );
}

export function useMobileStore(): MobileStoreContextValue {
  const ctx = useContext(MobileStoreContext);
  if (!ctx) throw new Error("useMobileStore must be inside MobileStoreProvider");
  return ctx;
}
