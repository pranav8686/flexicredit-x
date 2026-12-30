import React, { useState } from "react";
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { colors } from "@flexicredit/design-tokens";
import { useMobileStore } from "../src/context/MobileStoreContext";

export default function MobileAuthScreen() {
  const router = useRouter();
  const { firebaseConfigured, signInEmail, registerEmail } = useMobileStore();
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  async function handleEmailAuth() {
    setMsg(null);
    try {
      if (isRegister) {
        await registerEmail(email, password, name || "FlexiCredit Member");
      } else {
        await signInEmail(email, password);
      }
      router.replace("/(tabs)");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Authentication failed.");
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.wordmark}>flexicredit</Text>
        <Text style={styles.title}>Sign in with Email</Text>

        {msg && <Text style={styles.infoText}>{msg}</Text>}

        <View style={styles.card}>
          {isRegister && (
            <TextInput placeholder="Full name" value={name} onChangeText={setName} style={styles.input} />
          )}
          <TextInput placeholder="Email" value={email} onChangeText={setEmail} autoCapitalize="none" style={styles.input} />
          <TextInput placeholder="Password" value={password} onChangeText={setPassword} secureTextEntry style={styles.input} />
          <TouchableOpacity
            disabled={!firebaseConfigured}
            style={styles.primaryBtn}
            onPress={() => void handleEmailAuth()}
          >
            <Text style={styles.primaryBtnText}>{isRegister ? "Create account" : "Sign in"}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setIsRegister((v) => !v)}>
            <Text style={styles.linkText}>
              {isRegister ? "Already have an account? Sign in" : "New to FlexiCredit? Create account"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.brand.ivory },
  container: { padding: 20, gap: 14, flex: 1 },
  backText: { fontSize: 13, fontWeight: "600", color: colors.brand.stone },
  wordmark: { fontSize: 16, fontWeight: "700", color: colors.brand.jade },
  title: { fontSize: 24, fontWeight: "700", color: colors.brand.forest },
  row: { flexDirection: "row", gap: 8 },
  chip: {
    flex: 1,
    minHeight: 42,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.brand.border,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.brand.white,
  },
  chipActive: { backgroundColor: colors.brand.forest, borderColor: colors.brand.forest },
  chipText: { fontSize: 12, fontWeight: "700", color: colors.brand.ink },
  chipTextActive: { color: colors.brand.white },
  card: {
    backgroundColor: colors.brand.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.brand.border,
    padding: 16,
    gap: 12,
  },
  label: { fontSize: 12, fontWeight: "600", color: colors.brand.forest },
  input: {
    backgroundColor: colors.brand.ivory,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.brand.border,
    padding: 12,
    fontSize: 14,
  },
  primaryBtn: { backgroundColor: colors.brand.forest, borderRadius: 12, minHeight: 46, justifyContent: "center", alignItems: "center" },
  primaryBtnText: { color: colors.brand.white, fontSize: 14, fontWeight: "700" },
  linkText: { fontSize: 12, fontWeight: "600", color: colors.brand.jade, textAlign: "center" },
  infoText: { fontSize: 12, color: colors.brand.forest, backgroundColor: colors.brand.sageSoft, padding: 10, borderRadius: 10 },
});
