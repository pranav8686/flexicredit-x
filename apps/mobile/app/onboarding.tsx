import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { colors } from "@flexicredit/design-tokens";
import { CURATED_DEMO_SPECS } from "@flexicredit/dataset-factory";
import { SUPPORTED_LANGUAGES } from "@flexicredit/localization";
import type { SupportedLanguage } from "@flexicredit/shared-types";
import { useMobileStore } from "../src/context/MobileStoreContext";

const EARNING_PATTERNS = [
  { id: "delivery_partner", label: "Delivery Partner" },
  { id: "rideshare_driver", label: "Ride-Share Driver" },
  { id: "freelancer", label: "Freelancer" },
  { id: "daily_wage", label: "Daily-Wage Worker" },
  { id: "small_business", label: "Small Business Owner" },
  { id: "seasonal_worker", label: "Seasonal Worker" },
] as const;

const GOALS = [
  "Work vehicle & repairs",
  "Emergency buffer",
  "Equipment or tools",
  "Education fees",
] as const;

export default function MobileOnboardingScreen() {
  const router = useRouter();
  const { language, setLanguage, loadSampleProfile } = useMobileStore();
  const [step, setStep] = useState(1);
  const [pattern, setPattern] = useState<string>("delivery_partner");
  const [goal, setGoal] = useState<string>(GOALS[0]);
  const [selectedSpec, setSelectedSpec] = useState<string>("curated_volatile_delivery");

  async function finishOnboarding() {
    await loadSampleProfile(selectedSpec);
    router.replace("/(tabs)");
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.headerRow}>
          <Text style={styles.wordmark}>flexicredit</Text>
          <Text style={styles.stepPill}>Step {step} of 4</Text>
        </View>

        {step === 1 && (
          <View style={styles.card}>
            <Text style={styles.title}>Choose your language</Text>
            <Text style={styles.sub}>
              Financial explanations, budgets, and navigation adapt immediately to your language.
            </Text>
            {SUPPORTED_LANGUAGES.map((l) => (
              <TouchableOpacity
                key={l.code}
                onPress={() => setLanguage(l.code as SupportedLanguage)}
                style={[styles.choiceBtn, language === l.code && styles.choiceBtnActive]}
              >
                <Text style={[styles.choiceText, language === l.code && styles.choiceTextActive]}>
                  {l.nativeLabel}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {step === 2 && (
          <View style={styles.card}>
            <Text style={styles.title}>How do you mainly earn?</Text>
            <Text style={styles.sub}>
              Used strictly for financial planning presentation — never as a risk penalty.
            </Text>
            {EARNING_PATTERNS.map((p) => (
              <TouchableOpacity
                key={p.id}
                onPress={() => setPattern(p.id)}
                style={[styles.choiceBtn, pattern === p.id && styles.choiceBtnActive]}
              >
                <Text style={[styles.choiceText, pattern === p.id && styles.choiceTextActive]}>{p.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {step === 3 && (
          <View style={styles.card}>
            <Text style={styles.title}>Primary financial focus</Text>
            <Text style={styles.sub}>Pick a target to organize your planning workspace.</Text>
            {GOALS.map((g) => (
              <TouchableOpacity
                key={g}
                onPress={() => setGoal(g)}
                style={[styles.choiceBtn, goal === g && styles.choiceBtnActive]}
              >
                <Text style={[styles.choiceText, goal === g && styles.choiceTextActive]}>{g}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {step === 4 && (
          <View style={styles.card}>
            <Text style={styles.title}>Load explicitly labelled sample data</Text>
            <Text style={styles.sub}>
              Explore irregular cash flow safely with a synthetic worker profile before adding your own records.
            </Text>
            {CURATED_DEMO_SPECS.slice(0, 5).map((spec) => (
              <TouchableOpacity
                key={spec.id}
                onPress={() => setSelectedSpec(spec.id)}
                style={[styles.choiceBtn, selectedSpec === spec.id && styles.choiceBtnActive]}
              >
                <Text style={[styles.choiceText, selectedSpec === spec.id && styles.choiceTextActive]}>
                  {spec.label}
                </Text>
                <Text style={[styles.subSmall, selectedSpec === spec.id && { color: colors.brand.sage }]}>
                  {spec.subtitle}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <View style={styles.navRow}>
          {step > 1 ? (
            <TouchableOpacity style={styles.secondaryBtn} onPress={() => setStep((s) => s - 1)}>
              <Text style={styles.secondaryBtnText}>Back</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.secondaryBtn} onPress={() => router.replace("/(tabs)")}>
              <Text style={styles.secondaryBtnText}>Skip</Text>
            </TouchableOpacity>
          )}
          {step < 4 ? (
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setStep((s) => s + 1)}>
              <Text style={styles.primaryBtnText}>Continue</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.primaryBtn} onPress={() => void finishOnboarding()}>
              <Text style={styles.primaryBtnText}>Enter FlexiCredit</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.brand.ivory },
  scroll: { padding: 16, gap: 16, paddingBottom: 32 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  wordmark: { fontSize: 18, fontWeight: "800", color: colors.brand.forest, letterSpacing: -0.5 },
  stepPill: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.brand.forest,
    backgroundColor: colors.brand.sageSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
  },
  card: {
    backgroundColor: colors.brand.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.brand.border,
    padding: 16,
    gap: 10,
  },
  title: { fontSize: 20, fontWeight: "700", color: colors.brand.forest },
  sub: { fontSize: 12, color: colors.brand.stone, lineHeight: 18, marginBottom: 4 },
  subSmall: { fontSize: 11, color: colors.brand.stone },
  choiceBtn: {
    backgroundColor: colors.brand.ivory,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.brand.border,
    padding: 12,
    minHeight: 46,
    justifyContent: "center",
    gap: 2,
  },
  choiceBtnActive: { backgroundColor: colors.brand.forest, borderColor: colors.brand.forest },
  choiceText: { fontSize: 13, fontWeight: "700", color: colors.brand.forest },
  choiceTextActive: { color: colors.brand.white },
  navRow: { flexDirection: "row", gap: 10 },
  primaryBtn: {
    flex: 1,
    backgroundColor: colors.brand.forest,
    borderRadius: 12,
    minHeight: 48,
    justifyContent: "center",
    alignItems: "center",
  },
  primaryBtnText: { color: colors.brand.white, fontSize: 13, fontWeight: "700" },
  secondaryBtn: {
    flex: 1,
    backgroundColor: colors.brand.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.brand.border,
    minHeight: 48,
    justifyContent: "center",
    alignItems: "center",
  },
  secondaryBtnText: { color: colors.brand.forest, fontSize: 13, fontWeight: "700" },
});
