import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Cloud, CloudOff, RefreshCw } from "lucide-react-native";
import { colors } from "@flexicredit/design-tokens";
import { getDictionary } from "@flexicredit/localization";
import { useMobileStore } from "../context/MobileStoreContext";

export function SyncBanner() {
  const { syncHealth, offlineSimulated, setOfflineSimulated, language } = useMobileStore();
  const dict = getDictionary(language);

  const isOffline = syncHealth.status === "offline_pending" || offlineSimulated;
  const isSyncing = syncHealth.status === "synchronizing";

  const bg = isOffline
    ? colors.semantic.stress.bg
    : isSyncing
      ? colors.semantic.caution.bg
      : colors.semantic.sustainable.bg;
  const fg = isOffline
    ? colors.semantic.stress.text
    : isSyncing
      ? colors.semantic.caution.text
      : colors.semantic.sustainable.text;
  const label = isOffline
    ? offlineSimulated
      ? dict.sync.offline
      : dict.sync.pendingChanges
    : isSyncing
      ? dict.sync.synchronizing
      : dict.sync.connected;

  return (
    <View style={styles.wrapper}>
      <Pressable
        onPress={() => setOfflineSimulated(!offlineSimulated)}
        accessibilityRole="button"
        accessibilityLabel="Toggle offline test"
        style={[styles.syncRow, { backgroundColor: bg }]}
      >
        {isOffline ? (
          <CloudOff size={14} color={fg} />
        ) : isSyncing ? (
          <RefreshCw size={14} color={fg} />
        ) : (
          <Cloud size={14} color={fg} />
        )}
        <Text style={[styles.syncText, { color: fg }]} numberOfLines={1}>
          {label} · {syncHealth.lastOperationSummary}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { width: "100%" },
  syncRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.brand.border,
  },
  syncText: { fontSize: 11, fontWeight: "600", flex: 1 },
});
