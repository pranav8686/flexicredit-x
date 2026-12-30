import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import type { CalculatorKind } from "@flexicredit/shared-types";
import {
  calcEmiSummary,
  calcSavingsGoalTimeline,
  estimateIndiaTax,
  FLEXI_LEARN_LESSONS,
} from "@flexicredit/financial-engine";
import { formatINR, rupeesToPaise } from "@flexicredit/utilities";
import { useMobileStore } from "../src/context/MobileStoreContext";

export default function MobileExploreScreen() {
  const router = useRouter();
  const { resolvedPalette, language, completedLearnIds, completeLearnLesson } = useMobileStore();
  const [tab, setTab] = useState<"calc" | "tax" | "learn">("calc");
  const [calcKind, setCalcKind] = useState<CalculatorKind>("emi");
  const [amountStr, setAmountStr] = useState("50000");
  const [taxIncomeStr, setTaxIncomeStr] = useState("1350000");

  const amt = Math.max(1000, Number(amountStr) || 1000);
  const emiRes = calcEmiSummary({ principalPaise: rupeesToPaise(amt), annualInterestBps: 1400, durationMonths: 12 });
  const goalRes = calcSavingsGoalTimeline({
    targetPaise: rupeesToPaise(amt),
    currentSavedPaise: rupeesToPaise(Math.round(amt * 0.2)),
    monthlyContributionPaise: rupeesToPaise(2500),
    annualYieldBps: 600,
  });

  const taxRes = estimateIndiaTax({
    financialYear: "FY_2025_26",
    regime: "new",
    grossAnnualIncomePaise: rupeesToPaise(Math.max(0, Number(taxIncomeStr) || 0)),
    allowableBusinessExpensesPaise: 0,
    isSalariedForStandardDeduction: false,
    section80CPaise: 0,
    section80DPaise: 0,
  });

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: resolvedPalette.bg }]} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={{ fontSize: 13, fontWeight: "700", color: resolvedPalette.accent }}>← Back</Text>
        </TouchableOpacity>
        <Text style={[styles.title, { color: resolvedPalette.primary }]}>Explore Tools & Learning</Text>

        <View style={styles.row}>
          {(
            [
              ["calc", "Calculators"],
              ["tax", "Flexi Tax"],
              ["learn", "Flexi Learn"],
            ] as const
          ).map(([k, lbl]) => (
            <TouchableOpacity
              key={k}
              onPress={() => setTab(k)}
              style={[
                styles.chip,
                {
                  backgroundColor: tab === k ? resolvedPalette.primary : resolvedPalette.surface,
                  borderColor: resolvedPalette.border,
                },
              ]}
            >
              <Text style={{ fontSize: 12, fontWeight: "700", color: tab === k ? resolvedPalette.onPrimary : resolvedPalette.ink }}>
                {lbl}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {tab === "calc" && (
          <View style={[styles.card, { backgroundColor: resolvedPalette.surface, borderColor: resolvedPalette.border }]}>
            <Text style={[styles.cardTitle, { color: resolvedPalette.primary }]}>Flexi Calculator</Text>
            <View style={styles.row}>
              {(["emi", "savings_goal"] as const).map((k) => (
                <TouchableOpacity
                  key={k}
                  onPress={() => setCalcKind(k)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: calcKind === k ? resolvedPalette.accent : resolvedPalette.bg,
                      borderColor: resolvedPalette.border,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 11, fontWeight: "700", color: calcKind === k ? "#FFFCF8" : resolvedPalette.ink }}>
                    {k === "emi" ? "EMI (12m @14%)" : "Savings Goal"}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              keyboardType="numeric"
              value={amountStr}
              onChangeText={setAmountStr}
              style={[styles.input, { backgroundColor: resolvedPalette.bg, borderColor: resolvedPalette.border, color: resolvedPalette.ink }]}
            />
            <View style={[styles.resultBox, { backgroundColor: resolvedPalette.primary }]}>
              <Text style={{ fontSize: 14, fontWeight: "800", color: resolvedPalette.onPrimary }}>
                {calcKind === "emi"
                  ? `Monthly EMI: ${formatINR(emiRes.installmentPaise)} · Total Interest: ${formatINR(emiRes.totalInterestPaise)}`
                  : `Target ${formatINR(rupeesToPaise(amt))} · Est. Months (@₹2.5k/mo): ${goalRes.monthsToGoal ?? "-"}`}
              </Text>
            </View>
          </View>
        )}

        {tab === "tax" && (
          <View style={[styles.card, { backgroundColor: resolvedPalette.surface, borderColor: resolvedPalette.border }]}>
            <Text style={[styles.cardTitle, { color: resolvedPalette.primary }]}>Flexi Tax (FY 2025-26 New Regime)</Text>
            <Text style={{ fontSize: 11, color: resolvedPalette.mutedText }}>{taxRes.ruleVersionLabel}</Text>
            <TextInput
              keyboardType="numeric"
              value={taxIncomeStr}
              onChangeText={setTaxIncomeStr}
              style={[styles.input, { backgroundColor: resolvedPalette.bg, borderColor: resolvedPalette.border, color: resolvedPalette.ink }]}
            />
            <View style={[styles.resultBox, { backgroundColor: resolvedPalette.primary }]}>
              <Text style={{ fontSize: 14, fontWeight: "800", color: resolvedPalette.onPrimary }}>
                Est. Total Tax (incl. 4% Cess): {formatINR(taxRes.totalEstimatedTaxPaise)} ({taxRes.effectiveRatePct}%)
              </Text>
            </View>
            <Text style={{ fontSize: 11, color: resolvedPalette.mutedText }}>{taxRes.disclaimer}</Text>
          </View>
        )}

        {tab === "learn" && (
          <View style={{ gap: 10 }}>
            <Text style={{ fontSize: 12, fontWeight: "700", color: resolvedPalette.primary }}>
              Completed Badges: {completedLearnIds.length} / {FLEXI_LEARN_LESSONS.length}
            </Text>
            {FLEXI_LEARN_LESSONS.map((l) => (
              <View key={l.id} style={[styles.card, { backgroundColor: resolvedPalette.surface, borderColor: resolvedPalette.border }]}>
                <Text style={[styles.cardTitle, { color: resolvedPalette.primary }]}>{l.title[language]}</Text>
                <Text style={{ fontSize: 12, color: resolvedPalette.mutedText }}>{l.summary[language]}</Text>
                <Text style={{ fontSize: 12, fontWeight: "700", color: resolvedPalette.ink }}>{l.quizQuestion[language]}</Text>
                {l.quizOptions[language].map((opt, idx) => (
                  <TouchableOpacity
                    key={opt}
                    onPress={() => {
                      if (idx === l.correctIndex) completeLearnLesson(l.id);
                    }}
                    style={[styles.optBtn, { backgroundColor: resolvedPalette.bg, borderColor: resolvedPalette.border }]}
                  >
                    <Text style={{ fontSize: 12, color: resolvedPalette.ink }}>{opt}</Text>
                  </TouchableOpacity>
                ))}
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
  scroll: { padding: 16, gap: 12, paddingBottom: 32 },
  title: { fontSize: 22, fontWeight: "700" },
  row: { flexDirection: "row", gap: 8 },
  chip: { flex: 1, minHeight: 40, borderRadius: 10, borderWidth: 1, justifyContent: "center", alignItems: "center" },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 10 },
  cardTitle: { fontSize: 14, fontWeight: "700" },
  input: { borderRadius: 10, borderWidth: 1, padding: 11, fontSize: 14 },
  resultBox: { borderRadius: 12, padding: 12 },
  optBtn: { borderRadius: 10, borderWidth: 1, padding: 10 },
});
