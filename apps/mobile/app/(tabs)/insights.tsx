import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import * as Speech from "expo-speech";
import { buildDeterministicMultilingualExplanation } from "@flexicredit/ai-contracts";
import { SUPPORTED_LANGUAGES } from "@flexicredit/localization";
import { formatINR } from "@flexicredit/utilities";
import { useMobileStore } from "../../src/context/MobileStoreContext";
import { SyncBanner } from "../../src/components/SyncBanner";
import { MonthlyIncomeBarChart } from "../../src/components/NativeCharts";

export default function MobileInsightsScreen() {
  const router = useRouter();
  const {
    state,
    assessment,
    briefWeekly,
    alerts,
    wrappedMonthly,
    resolvedPalette,
    language,
    setLanguage,
  } = useMobileStore();
  const [question, setQuestion] = useState("Explain my financial situation");

  const aiResp = useMemo(
    () =>
      buildDeterministicMultilingualExplanation({
        question,
        language,
        detailLevel: "simple",
        profileName: state.profile.displayName,
        assessment,
      }),
    [question, language, state.profile.displayName, assessment],
  );

  function speakSummary() {
    Speech.stop();
    Speech.speak(aiResp.summary, {
      language: language === "hi" ? "hi-IN" : language === "mr" ? "mr-IN" : "en-IN",
    });
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: resolvedPalette.bg }]} edges={["top"]}>
      <SyncBanner />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.headerRow}>
          <Text style={[styles.title, { color: resolvedPalette.primary }]}>Insights & Vault</Text>
          <TouchableOpacity onPress={() => router.push("/explore")}>
            <Text style={{ fontSize: 12, fontWeight: "700", color: resolvedPalette.accent }}>Explore Tools →</Text>
          </TouchableOpacity>
        </View>

        {/* Flexi Wrapped Storytelling Card */}
        <View style={[styles.card, { backgroundColor: resolvedPalette.primary, borderColor: resolvedPalette.primary }]}>
          <Text style={{ fontSize: 13, fontWeight: "700", color: resolvedPalette.sand }}>
            Flexi Wrapped · {wrappedMonthly.periodLabel}
          </Text>
          <Text style={{ fontSize: 15, fontWeight: "800", color: resolvedPalette.onPrimary }}>
            Earned {formatINR(wrappedMonthly.totalIncomePaise)} · Spent {formatINR(wrappedMonthly.totalExpensesPaise)}
          </Text>
          <Text style={{ fontSize: 11, color: resolvedPalette.sand }}>
            Top spend: {wrappedMonthly.topExpenseCategory.replace(/_/g, " ")} ({formatINR(wrappedMonthly.topExpenseAmountPaise)})
          </Text>
        </View>

        {/* Flexi Radar Alerts */}
        {alerts.length > 0 && (
          <View style={[styles.card, { backgroundColor: resolvedPalette.surface, borderColor: resolvedPalette.border }]}>
            <Text style={[styles.cardTitle, { color: resolvedPalette.primary }]}>Flexi Radar Signals</Text>
            {alerts.slice(0, 2).map((a) => (
              <Text key={a.id} style={[styles.bodyText, { color: resolvedPalette.mutedText }]}>
                • {a.title}: {a.explanation}
              </Text>
            ))}
          </View>
        )}

        {/* Flexi Brief */}
        <View style={[styles.card, { backgroundColor: resolvedPalette.surface, borderColor: resolvedPalette.border }]}>
          <Text style={[styles.cardTitle, { color: resolvedPalette.primary }]}>Weekly Flexi Brief</Text>
          {briefWeekly.highlights.map((h, i) => (
            <Text key={i} style={[styles.bodyText, { color: resolvedPalette.ink }]}>• {h}</Text>
          ))}
        </View>

        {/* Income vs Essential Chart */}
        <View style={[styles.card, { backgroundColor: resolvedPalette.surface, borderColor: resolvedPalette.border }]}>
          <Text style={[styles.cardTitle, { color: resolvedPalette.primary }]}>6-Month Cash Flow</Text>
          <MonthlyIncomeBarChart
            series={assessment.volatility.monthlySeries}
            primaryColor={resolvedPalette.chartPrimary}
            expenseColor={resolvedPalette.chartExpense}
            labelColor={resolvedPalette.mutedText}
          />
        </View>

        {/* Flexi AI + Flexi Voice Multilingual */}
        <View style={[styles.card, { backgroundColor: resolvedPalette.surface, borderColor: resolvedPalette.border }]}>
          <Text style={[styles.cardTitle, { color: resolvedPalette.primary }]}>Flexi AI & Voice</Text>
          <View style={styles.row}>
            {SUPPORTED_LANGUAGES.map((l) => (
              <TouchableOpacity
                key={l.code}
                onPress={() => setLanguage(l.code)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: language === l.code ? resolvedPalette.primary : resolvedPalette.bg,
                    borderColor: resolvedPalette.border,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: "700",
                    color: language === l.code ? resolvedPalette.onPrimary : resolvedPalette.ink,
                  }}
                >
                  {l.nativeLabel}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <TextInput
            value={question}
            onChangeText={setQuestion}
            style={[styles.input, { backgroundColor: resolvedPalette.bg, borderColor: resolvedPalette.border, color: resolvedPalette.ink }]}
          />
          <Text style={[styles.bodyText, { color: resolvedPalette.ink }]}>{aiResp.summary}</Text>
          <TouchableOpacity
            style={[styles.speakBtn, { backgroundColor: resolvedPalette.primary }]}
            onPress={speakSummary}
          >
            <Text style={{ color: resolvedPalette.onPrimary, fontSize: 12, fontWeight: "700" }}>Listen (Text-to-Speech)</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 16, gap: 12, paddingBottom: 28 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 22, fontWeight: "700" },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 8 },
  cardTitle: { fontSize: 14, fontWeight: "700" },
  bodyText: { fontSize: 12, lineHeight: 18 },
  row: { flexDirection: "row", gap: 6 },
  chip: { flex: 1, minHeight: 38, borderRadius: 10, borderWidth: 1, justifyContent: "center", alignItems: "center" },
  input: { borderRadius: 10, borderWidth: 1, padding: 10, fontSize: 13 },
  speakBtn: { borderRadius: 10, minHeight: 42, justifyContent: "center", alignItems: "center" },
});
