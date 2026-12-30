import React, { useState } from "react";
import { ScrollView, Share, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import * as LocalAuthentication from "expo-local-authentication";
import { THEME_LIST } from "@flexicredit/design-tokens";
import { CURATED_DEMO_SPECS } from "@flexicredit/dataset-factory";
import { formatINR } from "@flexicredit/utilities";
import { useMobileStore } from "../../src/context/MobileStoreContext";
import { SyncBanner } from "../../src/components/SyncBanner";

export default function MobileProfileScreen() {
  const router = useRouter();
  const {
    state,
    cloudUser,
    assessment,
    hideBalances,
    toggleHideBalances,
    interfaceMode,
    setInterfaceMode,
    themeId,
    setTheme,
    appearanceMode,
    setAppearanceMode,
    lowPerformanceMode,
    setLowPerformanceMode,
    androidWidgetShowBalances,
    setAndroidWidgetShowBalances,
    resolvedPalette,
    loadSampleProfile,
    logout,
  } = useMobileStore();
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  async function handleBiometricLockTest() {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    if (!hasHardware) {
      setStatusMsg("Device biometric hardware not detected; use local PIN lock or password sign-in.");
      return;
    }
    const res = await LocalAuthentication.authenticateAsync({
      promptMessage: "Unlock FlexiCredit local session",
      fallbackLabel: "Use PIN",
    });
    setStatusMsg(
      res.success
        ? "Biometric local unlock verified (local device unlock only; server UID auth unchanged)."
        : "Biometric prompt cancelled.",
    );
  }

  async function handleShareReport() {
    await Share.share({
      title: "FlexiCredit Passport Summary (Synthetic)",
      message: `FlexiCredit Synthetic Summary for ${state.profile.displayName}\nEstimated safe installment: ${formatINR(assessment.timelineVerifiedInstallmentPaise)}/mo\nAvailable liquidity: ${formatINR(assessment.availableLiquidityPaise)}\nNote: Simulated affordability assessment using synthetic data only.`,
    });
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: resolvedPalette.bg }]} edges={["top"]}>
      <SyncBanner />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[styles.title, { color: resolvedPalette.primary }]}>Profile & Appearance</Text>

        {/* Identity & Single UID */}
        <View style={[styles.card, { backgroundColor: resolvedPalette.surface, borderColor: resolvedPalette.border }]}>
          <Text style={[styles.cardTitle, { color: resolvedPalette.primary }]}>{state.profile.displayName}</Text>
          <Text style={[styles.metaText, { color: resolvedPalette.mutedText }]}>
            UID: {cloudUser?.uid ?? "local_sample_session"}
          </Text>
          {cloudUser ? (
            <TouchableOpacity style={[styles.secondaryBtn, { backgroundColor: resolvedPalette.bg, borderColor: resolvedPalette.border }]} onPress={() => void logout()}>
              <Text style={[styles.secondaryBtnText, { color: resolvedPalette.primary }]}>Sign out</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: resolvedPalette.primary }]} onPress={() => router.push("/auth")}>
              <Text style={{ color: resolvedPalette.onPrimary, fontSize: 13, fontWeight: "700" }}>Sign in or link account</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Personalized Theme Engine */}
        <View style={[styles.card, { backgroundColor: resolvedPalette.surface, borderColor: resolvedPalette.border }]}>
          <Text style={[styles.cardTitle, { color: resolvedPalette.primary }]}>Signature Theme & Appearance</Text>
          <View style={styles.row}>
            {(["light", "dark", "system"] as const).map((m) => (
              <TouchableOpacity
                key={m}
                onPress={() => setAppearanceMode(m)}
                style={[
                  styles.modeChip,
                  {
                    backgroundColor: appearanceMode === m ? resolvedPalette.primary : resolvedPalette.bg,
                    borderColor: resolvedPalette.border,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: "700",
                    textTransform: "capitalize",
                    color: appearanceMode === m ? resolvedPalette.onPrimary : resolvedPalette.ink,
                  }}
                >
                  {m}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {THEME_LIST.map((spec) => {
            const active = themeId === spec.id;
            return (
              <TouchableOpacity
                key={spec.id}
                onPress={() => setTheme(spec.id)}
                style={[
                  styles.themeRow,
                  {
                    backgroundColor: active ? resolvedPalette.surfaceMuted : resolvedPalette.bg,
                    borderColor: active ? resolvedPalette.accent : resolvedPalette.border,
                  },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13, fontWeight: "700", color: resolvedPalette.primary }}>{spec.name}</Text>
                  <Text style={{ fontSize: 11, color: resolvedPalette.mutedText }}>{spec.subtitle}</Text>
                </View>
                <View style={{ flexDirection: "row", gap: 4 }}>
                  {[spec.light.primary, spec.light.accent, spec.light.sand].map((c, idx) => (
                    <View key={idx} style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: c }} />
                  ))}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Privacy, Widgets, Mode & Security */}
        <View style={[styles.card, { backgroundColor: resolvedPalette.surface, borderColor: resolvedPalette.border }]}>
          <Text style={[styles.cardTitle, { color: resolvedPalette.primary }]}>Controls, Privacy & Android Widget</Text>
          <TouchableOpacity
            style={[styles.secondaryBtn, { backgroundColor: resolvedPalette.bg, borderColor: resolvedPalette.border }]}
            onPress={() => setInterfaceMode(interfaceMode === "simple" ? "professional" : "simple")}
          >
            <Text style={[styles.secondaryBtnText, { color: resolvedPalette.primary }]}>
              View: {interfaceMode === "simple" ? "Simple (Tap for Standard)" : "Standard (Tap for Simple)"}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.secondaryBtn, { backgroundColor: resolvedPalette.bg, borderColor: resolvedPalette.border }]}
            onPress={() => setLowPerformanceMode(!lowPerformanceMode)}
          >
            <Text style={[styles.secondaryBtnText, { color: resolvedPalette.primary }]}>
              Low-performance mode: {lowPerformanceMode ? "ON" : "OFF"}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.secondaryBtn, { backgroundColor: resolvedPalette.bg, borderColor: resolvedPalette.border }]}
            onPress={() => setAndroidWidgetShowBalances(!androidWidgetShowBalances)}
          >
            <Text style={[styles.secondaryBtnText, { color: resolvedPalette.primary }]}>
              Android Widget Balances: {androidWidgetShowBalances ? "Visible" : "Hidden (Privacy Default)"}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.secondaryBtn, { backgroundColor: resolvedPalette.bg, borderColor: resolvedPalette.border }]}
            onPress={toggleHideBalances}
          >
            <Text style={[styles.secondaryBtnText, { color: resolvedPalette.primary }]}>
              {hideBalances ? "Show in-app amounts" : "Hide in-app amounts"}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.secondaryBtn, { backgroundColor: resolvedPalette.bg, borderColor: resolvedPalette.border }]}
            onPress={() => void handleBiometricLockTest()}
          >
            <Text style={[styles.secondaryBtnText, { color: resolvedPalette.primary }]}>Test biometric / PIN local lock</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: resolvedPalette.primary }]}
            onPress={() => void handleShareReport()}
          >
            <Text style={{ color: resolvedPalette.onPrimary, fontSize: 13, fontWeight: "700" }}>Share financial passport summary</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.secondaryBtn, { backgroundColor: resolvedPalette.bg, borderColor: resolvedPalette.border }]}
            onPress={() => router.push("/onboarding")}
          >
            <Text style={[styles.secondaryBtnText, { color: resolvedPalette.primary }]}>Open guided setup & sample profiles</Text>
          </TouchableOpacity>
          {statusMsg && <Text style={[styles.metaText, { color: resolvedPalette.mutedText }]}>{statusMsg}</Text>}
        </View>

        <View style={[styles.card, { backgroundColor: resolvedPalette.surface, borderColor: resolvedPalette.border }]}>
          <Text style={[styles.cardTitle, { color: resolvedPalette.primary }]}>Sample Profile Explorer</Text>
          {CURATED_DEMO_SPECS.map((spec) => {
            const selected = state.profile.demoProfileId === spec.id;
            return (
              <TouchableOpacity
                key={spec.id}
                onPress={() => void loadSampleProfile(spec.id)}
                style={[
                  styles.profileRow,
                  { backgroundColor: selected ? resolvedPalette.primary : resolvedPalette.bg },
                ]}
              >
                <Text style={{ fontSize: 13, fontWeight: "700", color: selected ? resolvedPalette.onPrimary : resolvedPalette.primary }}>
                  {spec.label}
                </Text>
                <Text style={{ fontSize: 11, color: selected ? resolvedPalette.sand : resolvedPalette.mutedText }}>
                  {spec.subtitle}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 16, gap: 14, paddingBottom: 32 },
  title: { fontSize: 22, fontWeight: "700" },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 10 },
  cardTitle: { fontSize: 14, fontWeight: "700" },
  row: { flexDirection: "row", gap: 6 },
  modeChip: { flex: 1, minHeight: 38, borderRadius: 10, borderWidth: 1, justifyContent: "center", alignItems: "center" },
  themeRow: { flexDirection: "row", alignItems: "center", gap: 10, padding: 11, borderRadius: 12, borderWidth: 1 },
  primaryBtn: { borderRadius: 12, minHeight: 44, justifyContent: "center", alignItems: "center" },
  secondaryBtn: { borderRadius: 12, borderWidth: 1, minHeight: 44, justifyContent: "center", alignItems: "center" },
  secondaryBtnText: { fontSize: 12, fontWeight: "700" },
  metaText: { fontSize: 11, lineHeight: 16 },
  profileRow: { borderRadius: 12, padding: 12, gap: 2 },
});
