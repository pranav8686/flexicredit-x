import React, { useMemo, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Eye, EyeOff } from "lucide-react-native";
import type { BriefPeriod, FinanceWorkspaceScope } from "@flexicredit/shared-types";
import { getDictionary } from "@flexicredit/localization";
import { formatINR } from "@flexicredit/utilities";
import { useMobileStore } from "../../src/context/MobileStoreContext";
import { SyncBanner } from "../../src/components/SyncBanner";
import {
  InteractiveTrendChart,
  PressableScaleCard,
  SwipeableDeck,
} from "../../src/components/GestureMotionPrimitives";

const SCOPES: FinanceWorkspaceScope[] = ["combined", "personal", "business"];

export default function MobileHomeScreen() {
  const router = useRouter();
  const {
    state,
    assessment,
    briefDaily,
    briefWeekly,
    briefMonthly,
    businessSummary,
    subscriptionSummary,
    workspaceScope,
    setWorkspaceScope,
    resolvedPalette,
    reduceMotion,
    hideBalances,
    toggleHideBalances,
    refreshWorkspace,
    language,
  } = useMobileStore();
  const dict = getDictionary(language);

  const [pulseTab, setPulseTab] = useState<BriefPeriod>("weekly");
  const [refreshing, setRefreshing] = useState(false);

  const mask = (paise: number) => (hideBalances ? "₹ •••••" : formatINR(paise));
  const activeBrief = pulseTab === "daily" ? briefDaily : pulseTab === "monthly" ? briefMonthly : briefWeekly;

  const recent = useMemo(() => {
    return [
      ...state.incomes.slice(0, 3).map((i) => ({ id: i.id, title: i.sourceName, date: i.date, amt: i.amountPaise, kind: "income" as const })),
      ...state.expenses.slice(0, 3).map((e) => ({ id: e.id, title: e.category.replace(/_/g, " "), date: e.date, amt: e.amountPaise, kind: "expense" as const })),
    ]
      .sort((a, b) => (a.date < b.date ? 1 : -1))
      .slice(0, 4);
  }, [state.incomes, state.expenses]);

  const seriesSlice = assessment.volatility.monthlySeries.slice(-6);
  const trendValues = useMemo(() => seriesSlice.map((m) => m.incomePaise), [seriesSlice]);
  const trendLabels = useMemo(() => seriesSlice.map((m) => m.month.slice(2)), [seriesSlice]);

  const walletBalance =
    workspaceScope === "business"
      ? Math.max(0, businessSummary.netOperatingProfitPaise)
      : assessment.availableLiquidityPaise;

  const cycleScope = (dir: -1 | 1) => {
    const idx = SCOPES.indexOf(workspaceScope);
    const next = SCOPES[(idx + dir + SCOPES.length) % SCOPES.length]!;
    setWorkspaceScope(next);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: resolvedPalette.bg }]} edges={["top"]}>
      <SyncBanner />
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await refreshWorkspace();
              setRefreshing(false);
            }}
          />
        }
      >
        <View style={styles.topRow}>
          <View>
            <Text style={[styles.wordmark, { color: resolvedPalette.primary }]}>flexicredit</Text>
            <Text style={[styles.greeting, { color: resolvedPalette.ink }]}>
              Good day, {state.profile.displayName.split(" ")[0]}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => router.push("/(tabs)/profile")}
            style={[styles.avatar, { backgroundColor: resolvedPalette.primary }]}
          >
            <Text style={[styles.avatarText, { color: resolvedPalette.onPrimary }]}>
              {(state.profile.displayName[0] ?? "F").toUpperCase()}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Swipeable Signature Wallet Card */}
        <SwipeableDeck
          disableMotion={reduceMotion}
          onSwipeLeft={() => cycleScope(1)}
          onSwipeRight={() => cycleScope(-1)}
        >
          <View style={[styles.heroCard, { backgroundColor: resolvedPalette.primary }]}>
            <View style={styles.heroHeader}>
              <Text style={[styles.heroLabel, { color: resolvedPalette.sand }]}>
                {workspaceScope.toUpperCase()} · SIMULATED BALANCE
              </Text>
              <TouchableOpacity
                onPress={toggleHideBalances}
                style={styles.eyeBtn}
                accessibilityLabel={hideBalances ? "Show financial amounts" : "Hide financial amounts"}
              >
                {hideBalances ? (
                  <EyeOff size={16} color={resolvedPalette.sand} />
                ) : (
                  <Eye size={16} color={resolvedPalette.sand} />
                )}
              </TouchableOpacity>
            </View>

            <Text style={[styles.heroValue, { color: resolvedPalette.onPrimary }]}>
              {mask(walletBalance)}
            </Text>
            <Text style={[styles.heroSub, { color: resolvedPalette.sand }]}>
              {assessment.requiredEmergencyBufferPaise > 0
                ? `~${assessment.emergencyCoverageDays} days buffer`
                : "Add expenses for buffer days"}{" "}
              · Safe installment {mask(assessment.timelineVerifiedInstallmentPaise)}/mo
            </Text>

            <InteractiveTrendChart
              values={trendValues}
              labels={trendLabels}
              palette={resolvedPalette}
              hidden={hideBalances}
            />

            {/* Accessible scope switcher + pagination dots */}
            <View style={styles.scopeRow}>
              {SCOPES.map((sc) => (
                <TouchableOpacity
                  key={sc}
                  onPress={() => setWorkspaceScope(sc)}
                  style={[
                    styles.scopePill,
                    workspaceScope === sc && { backgroundColor: resolvedPalette.surface },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 10,
                      fontWeight: "700",
                      textTransform: "capitalize",
                      color: workspaceScope === sc ? resolvedPalette.ink : resolvedPalette.onPrimary,
                    }}
                  >
                    {sc}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </SwipeableDeck>

        {/* KPIs */}
        <View style={styles.kpiRow}>
          <View style={[styles.kpiCard, { backgroundColor: resolvedPalette.surface, borderColor: resolvedPalette.border }]}>
            <Text style={[styles.kpiLabel, { color: resolvedPalette.mutedText }]}>Income (30d)</Text>
            <Text style={[styles.kpiVal, { color: resolvedPalette.primary }]}>{mask(briefMonthly.incomeReceivedPaise)}</Text>
          </View>
          <View style={[styles.kpiCard, { backgroundColor: resolvedPalette.surface, borderColor: resolvedPalette.border }]}>
            <Text style={[styles.kpiLabel, { color: resolvedPalette.mutedText }]}>Expenses (30d)</Text>
            <Text style={[styles.kpiVal, { color: resolvedPalette.ink }]}>{mask(briefMonthly.expensesRecordedPaise)}</Text>
          </View>
          <View style={[styles.kpiCard, { backgroundColor: resolvedPalette.surface, borderColor: resolvedPalette.border }]}>
            <Text style={[styles.kpiLabel, { color: resolvedPalette.mutedText }]}>Recurring</Text>
            <Text style={[styles.kpiVal, { color: resolvedPalette.accent }]}>{mask(subscriptionSummary.totalMonthlyRecurringPaise)}</Text>
          </View>
        </View>

        {/* Quick Actions (including Explore Tools) */}
        <View style={styles.actionsGrid}>
          {[
            { label: dict.simpleActions.addIncome, route: "/(tabs)/activity" as const },
            { label: dict.simpleActions.checkAffordability, route: "/(tabs)/plan" as const },
            { label: "Calculator & Tax", route: "/explore" as const },
            { label: "Learn & Brief", route: "/(tabs)/insights" as const },
          ].map((act) => (
            <PressableScaleCard
              key={act.label}
              disableMotion={reduceMotion}
              onPress={() => router.push(act.route)}
              style={[
                styles.actionCard,
                { backgroundColor: resolvedPalette.surface, borderColor: resolvedPalette.border },
              ]}
            >
              <Text style={[styles.actionLabel, { color: resolvedPalette.primary }]}>{act.label}</Text>
            </PressableScaleCard>
          ))}
        </View>

        {/* Flexi Pulse Interactive Briefing */}
        <View style={[styles.sectionCard, { backgroundColor: resolvedPalette.surface, borderColor: resolvedPalette.border }]}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: resolvedPalette.primary }]}>Flexi Pulse Briefing</Text>
            <View style={{ flexDirection: "row", gap: 6 }}>
              {(["daily", "weekly", "monthly"] as const).map((p) => (
                <TouchableOpacity
                  key={p}
                  onPress={() => setPulseTab(p)}
                  style={[
                    styles.miniChip,
                    {
                      backgroundColor: pulseTab === p ? resolvedPalette.primary : resolvedPalette.surfaceMuted,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 10,
                      fontWeight: "700",
                      textTransform: "capitalize",
                      color: pulseTab === p ? resolvedPalette.onPrimary : resolvedPalette.ink,
                    }}
                  >
                    {p}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          <Text style={[styles.outlookTitle, { color: resolvedPalette.ink }]}>
            {activeBrief.stressNotice ?? "Buffer comfortably covers upcoming scheduled obligations."}
          </Text>
          <Text style={[styles.outlookBody, { color: resolvedPalette.mutedText }]}>
            {(() => {
              const summaryText = activeBrief.highlights.filter(Boolean).slice(0, 2).join(" ");
              return hideBalances ? summaryText.replace(/₹[\d,]+/g, "₹ •••••") : summaryText;
            })()}
          </Text>
        </View>

        {/* Recent Transactions */}
        <View style={[styles.sectionCard, { backgroundColor: resolvedPalette.surface, borderColor: resolvedPalette.border }]}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: resolvedPalette.primary }]}>Recent Activity</Text>
            <TouchableOpacity onPress={() => router.push("/(tabs)/activity")}>
              <Text style={{ fontSize: 12, fontWeight: "700", color: resolvedPalette.accent }}>View All →</Text>
            </TouchableOpacity>
          </View>
          {recent.map((tx) => (
            <View key={tx.id} style={[styles.txRow, { backgroundColor: resolvedPalette.bg }]}>
              <View>
                <Text style={[styles.txTitle, { color: resolvedPalette.ink }]}>{tx.title}</Text>
                <Text style={[styles.txDate, { color: resolvedPalette.mutedText }]}>{tx.date}</Text>
              </View>
              <Text
                style={[
                  styles.txAmt,
                  {
                    color:
                      tx.kind === "income"
                        ? resolvedPalette.semantic.sustainable.text
                        : resolvedPalette.ink,
                  },
                ]}
              >
                {tx.kind === "income" ? "+" : "-"}
                {mask(tx.amt)}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 16, gap: 14, paddingBottom: 28 },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  wordmark: { fontSize: 18, fontWeight: "800", letterSpacing: -0.5 },
  greeting: { fontSize: 18, fontWeight: "700", marginTop: 2 },
  avatar: { width: 42, height: 42, borderRadius: 21, justifyContent: "center", alignItems: "center" },
  avatarText: { fontWeight: "700", fontSize: 16 },
  heroCard: { borderRadius: 20, padding: 18, gap: 8 },
  heroHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  heroLabel: { fontSize: 11, fontWeight: "700", letterSpacing: 0.4 },
  eyeBtn: { padding: 6, borderRadius: 8, backgroundColor: "rgba(255,255,255,0.12)" },
  heroValue: { fontSize: 28, fontWeight: "800", fontVariant: ["tabular-nums"] },
  heroSub: { fontSize: 12 },
  scopeRow: { flexDirection: "row", gap: 6, marginTop: 4 },
  scopePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 99,
    backgroundColor: "rgba(255,255,255,0.14)",
  },
  kpiRow: { flexDirection: "row", gap: 8 },
  kpiCard: { flex: 1, borderRadius: 14, borderWidth: 1, padding: 12 },
  kpiLabel: { fontSize: 11 },
  kpiVal: { fontSize: 14, fontWeight: "700", fontVariant: ["tabular-nums"], marginTop: 2 },
  actionsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  actionCard: {
    width: "48.8%",
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    minHeight: 48,
    justifyContent: "center",
  },
  actionLabel: { fontSize: 13, fontWeight: "700" },
  sectionCard: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 10 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sectionTitle: { fontSize: 14, fontWeight: "700" },
  miniChip: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  outlookTitle: { fontSize: 13, fontWeight: "700" },
  outlookBody: { fontSize: 12, lineHeight: 18 },
  txRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderRadius: 10,
    padding: 10,
  },
  txTitle: { fontSize: 13, fontWeight: "600", textTransform: "capitalize" },
  txDate: { fontSize: 11, marginTop: 1 },
  txAmt: { fontSize: 13, fontWeight: "700", fontVariant: ["tabular-nums"] },
});
