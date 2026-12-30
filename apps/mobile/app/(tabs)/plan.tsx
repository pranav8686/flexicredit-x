import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { planFinancialRecovery } from "@flexicredit/financial-engine";
import { optimizeRepaymentSchedules } from "@flexicredit/optimization-engine";
import {
  DEFAULT_TWIN_LEVERS,
  runThreeScenarioSuite,
  simulateDigitalTwin,
} from "@flexicredit/simulation-engine";
import { formatINR } from "@flexicredit/utilities";
import { useMobileStore } from "../../src/context/MobileStoreContext";
import { SyncBanner } from "../../src/components/SyncBanner";
import { InteractiveTrendChart } from "../../src/components/GestureMotionPrimitives";

export default function MobilePlanScreen() {
  const router = useRouter();
  const { state, assessment, budgetProgress, resolvedPalette, applyAdaptiveBudgets } = useMobileStore();
  const [section, setSection] = useState<"affordability" | "twin" | "budgets" | "recovery">("affordability");
  const [loanRupees, setLoanRupees] = useState(25000);
  const [missedDays, setMissedDays] = useState(4);

  const suite = useMemo(
    () =>
      runThreeScenarioSuite(state.profile, state.incomes, state.expenses, state.obligations, {
        proposedLoanPrincipalPaise: loanRupees * 100,
        annualInterestBps: 1400,
        durationMonths: 12,
        installmentFrequency: "fortnightly",
        repaymentDayOffset: 5,
        minimumLiquidityBufferPaise: assessment.requiredEmergencyBufferPaise,
        horizonDays: 60,
        adverseOverrides: { missedWorkingDaysPerMonth: missedDays },
      }),
    [state, loanRupees, missedDays, assessment.requiredEmergencyBufferPaise],
  );

  const opt = useMemo(
    () =>
      optimizeRepaymentSchedules(state.profile, state.incomes, state.expenses, state.obligations, assessment, {
        requestedPrincipalPaise: loanRupees * 100,
        annualInterestBps: 1400,
      }),
    [state, assessment, loanRupees],
  );

  const twin = useMemo(
    () =>
      simulateDigitalTwin(state.profile, state.incomes, state.expenses, state.obligations, {
        ...DEFAULT_TWIN_LEVERS,
        missedWorkingDaysPerMonth: missedDays,
      }),
    [state, missedDays],
  );

  const recovery = useMemo(
    () =>
      planFinancialRecovery(assessment, {
        lostIncomeWeeks: Math.max(1, Math.round(missedDays / 4)),
        emergencyMedicalOrRepairPaise: 500_000,
        operatingCostIncreasePct: 10,
        payoutDelayDays: 5,
        essentialCutPct: 10,
      }),
    [assessment, missedDays],
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: resolvedPalette.bg }]} edges={["top"]}>
      <SyncBanner />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.headerRow}>
          <Text style={[styles.title, { color: resolvedPalette.primary }]}>Financial Plan</Text>
          <TouchableOpacity onPress={() => router.push("/explore")}>
            <Text style={{ fontSize: 12, fontWeight: "700", color: resolvedPalette.accent }}>Calculators & Tax →</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.row}>
          {(
            [
              ["affordability", "Afford"],
              ["twin", "Twin Pro"],
              ["recovery", "Recovery"],
              ["budgets", "Budgets"],
            ] as const
          ).map(([k, lbl]) => (
            <TouchableOpacity
              key={k}
              onPress={() => setSection(k)}
              style={[
                styles.chip,
                {
                  backgroundColor: section === k ? resolvedPalette.primary : resolvedPalette.surface,
                  borderColor: resolvedPalette.border,
                },
              ]}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "700",
                  color: section === k ? resolvedPalette.onPrimary : resolvedPalette.ink,
                }}
              >
                {lbl}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {section === "affordability" && (
          <>
            <View style={[styles.card, { backgroundColor: resolvedPalette.surface, borderColor: resolvedPalette.border }]}>
              <Text style={[styles.cardTitle, { color: resolvedPalette.primary }]}>
                Simulated Repayment Plan (₹{loanRupees.toLocaleString("en-IN")})
              </Text>
              <View style={styles.row}>
                {[15000, 25000, 40000].map((amt) => (
                  <TouchableOpacity
                    key={amt}
                    onPress={() => setLoanRupees(amt)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: loanRupees === amt ? resolvedPalette.accent : resolvedPalette.bg,
                        borderColor: resolvedPalette.border,
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 11, fontWeight: "700", color: loanRupees === amt ? "#FFFCF8" : resolvedPalette.ink }}>
                      ₹{(amt / 1000).toFixed(0)}k
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={{ fontSize: 16, fontWeight: "800", color: resolvedPalette.primary, fontVariant: ["tabular-nums"] }}>
                Safe capacity: {formatINR(assessment.timelineVerifiedInstallmentPaise)}/mo
              </Text>
              <Text style={{ fontSize: 11, color: resolvedPalette.mutedText }}>
                Feasible schedules: {opt.feasibleCount} · Buffer: {formatINR(assessment.requiredEmergencyBufferPaise)}
              </Text>
            </View>

            <View style={[styles.card, { backgroundColor: resolvedPalette.surface, borderColor: resolvedPalette.border }]}>
              <Text style={[styles.cardTitle, { color: resolvedPalette.primary }]}>Three-Scenario Stress Check</Text>
              {[
                { name: "Optimistic", r: suite.optimistic },
                { name: "Expected", r: suite.expected },
                { name: "Adverse", r: suite.adverse },
              ].map((s) => (
                <View key={s.name} style={[styles.subRow, { backgroundColor: resolvedPalette.bg }]}>
                  <Text style={{ fontWeight: "700", fontSize: 13, color: resolvedPalette.ink }}>{s.name}</Text>
                  <Text style={{ fontSize: 11, color: resolvedPalette.mutedText }}>
                    Min bal: {formatINR(s.r.minimumBalancePaise)} · Shortfall days: {s.r.shortfallDays}d
                  </Text>
                </View>
              ))}
            </View>
          </>
        )}

        {section === "twin" && (
          <View style={[styles.card, { backgroundColor: resolvedPalette.primary }]}>
            <Text style={{ fontSize: 15, fontWeight: "700", color: resolvedPalette.onPrimary }}>
              FlexiTwin Pro ({missedDays} missed days/mo)
            </Text>
            <View style={styles.row}>
              {[0, 4, 8, 12].map((d) => (
                <TouchableOpacity
                  key={d}
                  onPress={() => setMissedDays(d)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: missedDays === d ? resolvedPalette.sand : "rgba(255,255,255,0.14)",
                      borderColor: "transparent",
                    },
                  ]}
                >
                  <Text style={{ fontSize: 11, fontWeight: "700", color: missedDays === d ? resolvedPalette.primary : resolvedPalette.onPrimary }}>
                    {d}d
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={{ fontSize: 13, color: resolvedPalette.sand }}>
              Simulated capacity: {formatINR(twin.twinAssessment.timelineVerifiedInstallmentPaise)}/mo (Delta:{" "}
              {formatINR(twin.deltas.installmentCapacityDiffPaise)})
            </Text>
            <InteractiveTrendChart
              values={twin.twinTimeline.timeline.filter((_, i) => i % 5 === 0).map((p) => p.closingBalancePaise)}
              labels={twin.twinTimeline.timeline.filter((_, i) => i % 5 === 0).map((p) => `D${p.dayIndex + 1}`)}
              palette={resolvedPalette}
            />
          </View>
        )}

        {section === "recovery" && (
          <View style={[styles.card, { backgroundColor: resolvedPalette.surface, borderColor: resolvedPalette.border }]}>
            <Text style={[styles.cardTitle, { color: resolvedPalette.primary }]}>Flexi Recovery Planner</Text>
            <Text style={{ fontSize: 12, color: resolvedPalette.mutedText }}>
              Models ₹5,000 repair/medical shock + {Math.max(1, Math.round(missedDays / 4))} lost week(s):
            </Text>
            <Text style={{ fontSize: 14, fontWeight: "700", color: resolvedPalette.semantic.stress.text }}>
              Total Impact: {formatINR(recovery.totalShockPaise)} · Gap: {formatINR(recovery.projectedShortfallPaise)}
            </Text>
            <Text style={{ fontSize: 13, fontWeight: "700", color: resolvedPalette.primary }}>
              Est. Recovery Horizon: {recovery.estimatedRecoveryMonths} months · Temp Installment Cap: {formatINR(recovery.revisedSafeInstallmentPaise)}/mo
            </Text>
            {recovery.recommendedActions.map((act, i) => (
              <Text key={i} style={{ fontSize: 11, color: resolvedPalette.mutedText }}>• {act}</Text>
            ))}
          </View>
        )}

        {section === "budgets" && (
          <View style={[styles.card, { backgroundColor: resolvedPalette.surface, borderColor: resolvedPalette.border }]}>
            <Text style={[styles.cardTitle, { color: resolvedPalette.primary }]}>Flexi Autopilot Adaptive Budgets</Text>
            <TouchableOpacity
              onPress={() => void applyAdaptiveBudgets()}
              style={[styles.primaryBtn, { backgroundColor: resolvedPalette.primary }]}
            >
              <Text style={{ color: resolvedPalette.onPrimary, fontSize: 12, fontWeight: "700" }}>
                Apply Conservative Budget Ranges
              </Text>
            </TouchableOpacity>
            {budgetProgress.map((bp) => (
              <View key={bp.budget.id} style={[styles.subRow, { backgroundColor: resolvedPalette.bg }]}>
                <Text style={{ fontWeight: "700", fontSize: 13, color: resolvedPalette.ink }}>{bp.budget.title}</Text>
                <Text style={{ fontSize: 11, color: resolvedPalette.mutedText }}>
                  Spent {formatINR(bp.spentPaise)} of {formatINR(bp.budget.limitPaise)} ({bp.utilizationPct}%)
                </Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 16, gap: 12, paddingBottom: 28 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 22, fontWeight: "700" },
  row: { flexDirection: "row", gap: 6 },
  chip: { flex: 1, minHeight: 40, borderRadius: 10, borderWidth: 1, justifyContent: "center", alignItems: "center" },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 10 },
  cardTitle: { fontSize: 14, fontWeight: "700" },
  subRow: { borderRadius: 10, padding: 10, gap: 2 },
  primaryBtn: { borderRadius: 12, minHeight: 44, justifyContent: "center", alignItems: "center" },
});
