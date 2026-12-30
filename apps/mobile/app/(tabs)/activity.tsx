import React, { useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { containsSensitiveCredentialPattern } from "@flexicredit/validation";
import { formatINR, getTodayIST, rupeesToPaise } from "@flexicredit/utilities";
import { useMobileStore } from "../../src/context/MobileStoreContext";
import { SyncBanner } from "../../src/components/SyncBanner";
import {
  GestureBottomSheet,
  SwipeableTransactionRow,
} from "../../src/components/GestureMotionPrimitives";

export default function MobileActivityScreen() {
  const {
    state,
    businessSummary,
    subscriptionSummary,
    resolvedPalette,
    reduceMotion,
    addIncome,
    addExpense,
    deleteIncome,
    deleteExpense,
    refreshWorkspace,
  } = useMobileStore();

  const [filterTab, setFilterTab] = useState<"all" | "business" | "subscriptions">("all");
  const [search, setSearch] = useState("");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [kind, setKind] = useState<"income" | "expense">("income");
  const [amountStr, setAmountStr] = useState("2500");
  const [label, setLabel] = useState("SwiftBox Payout");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const items = useMemo(() => {
    const inc = state.incomes.map((i) => ({
      id: i.id,
      kind: "income" as const,
      date: i.date,
      title: i.sourceName,
      amountPaise: i.amountPaise,
    }));
    const exp = state.expenses.map((e) => ({
      id: e.id,
      kind: "expense" as const,
      date: e.date,
      title: e.category.replace(/_/g, " "),
      amountPaise: e.amountPaise,
    }));
    return [...inc, ...exp]
      .filter((r) => !search.trim() || r.title.toLowerCase().includes(search.toLowerCase()) || r.date.includes(search))
      .sort((a, b) => (a.date < b.date ? 1 : -1))
      .slice(0, 30);
  }, [state.incomes, state.expenses, search]);

  async function handleSave() {
    setErrorMsg(null);
    const amt = Number(amountStr);
    if (!Number.isFinite(amt) || amt <= 0) {
      setErrorMsg("Enter a valid positive INR amount.");
      return;
    }
    if (containsSensitiveCredentialPattern(label)) {
      setErrorMsg("Do not enter real Aadhaar, PAN, or credential numbers.");
      return;
    }
    if (kind === "income") {
      await addIncome({
        date: getTodayIST(),
        amountPaise: rupeesToPaise(amt),
        sourceName: label.trim() || "Income",
        description: "Added from mobile",
      });
    } else {
      await addExpense({
        date: getTodayIST(),
        amountPaise: rupeesToPaise(amt),
        category: "fuel",
        description: label.trim() || "Expense",
      });
    }
    setSheetOpen(false);
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: resolvedPalette.bg }]} edges={["top"]}>
      <SyncBanner />
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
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
          <View style={styles.headerRow}>
            <Text style={[styles.title, { color: resolvedPalette.primary }]}>Activity</Text>
            <TouchableOpacity
              onPress={() => setSheetOpen(true)}
              style={[styles.addFab, { backgroundColor: resolvedPalette.primary }]}
            >
              <Text style={{ color: resolvedPalette.onPrimary, fontSize: 12, fontWeight: "700" }}>
                + Add Entry
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.row}>
            {(
              [
                ["all", "Ledger"],
                ["business", "Business"],
                ["subscriptions", "Subscriptions"],
              ] as const
            ).map(([k, lbl]) => (
              <TouchableOpacity
                key={k}
                onPress={() => setFilterTab(k)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: filterTab === k ? resolvedPalette.primary : resolvedPalette.surface,
                    borderColor: resolvedPalette.border,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: "700",
                    color: filterTab === k ? resolvedPalette.onPrimary : resolvedPalette.ink,
                  }}
                >
                  {lbl}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {filterTab === "business" && (
            <View style={[styles.card, { backgroundColor: resolvedPalette.surface, borderColor: resolvedPalette.border }]}>
              <Text style={[styles.cardTitle, { color: resolvedPalette.primary }]}>Flexi Business Summary</Text>
              <Text style={[styles.metaText, { color: resolvedPalette.mutedText }]}>
                Business cash flow separated from personal items (excluded transfers: {formatINR(businessSummary.excludedInternalTransfersPaise)}).
              </Text>
              <Text style={[styles.statLine, { color: resolvedPalette.ink }]}>
                Gross Revenue: {formatINR(businessSummary.grossBusinessRevenuePaise)} ({businessSummary.profitMarginPct}% margin)
              </Text>
              <Text style={[styles.statLine, { color: resolvedPalette.ink }]}>
                Operating Costs: {formatINR(businessSummary.operatingExpensesPaise)} (Fuel: {formatINR(businessSummary.fuelAndTransportPaise)})
              </Text>
              <Text style={[styles.statLine, { color: resolvedPalette.semantic.sustainable.text }]}>
                Net Operating Surplus: {formatINR(businessSummary.netOperatingProfitPaise)}
              </Text>
            </View>
          )}

          {filterTab === "subscriptions" && (
            <View style={[styles.card, { backgroundColor: resolvedPalette.surface, borderColor: resolvedPalette.border }]}>
              <Text style={[styles.cardTitle, { color: resolvedPalette.primary }]}>
                Flexi Subscriptions ({subscriptionSummary.subscriptions.length})
              </Text>
              <Text style={[styles.statLine, { color: resolvedPalette.accent }]}>
                Est. Annualized: {formatINR(subscriptionSummary.totalAnnualizedPaise)} / yr
              </Text>
              {subscriptionSummary.subscriptions.length === 0 ? (
                <Text style={[styles.metaText, { color: resolvedPalette.mutedText }]}>
                  No recurring expense cadence detected yet.
                </Text>
              ) : (
                subscriptionSummary.subscriptions.map((s) => (
                  <View key={s.id} style={[styles.subRow, { backgroundColor: resolvedPalette.bg }]}>
                    <Text style={{ fontWeight: "700", fontSize: 12, color: resolvedPalette.ink }}>{s.name}</Text>
                    <Text style={{ fontSize: 11, color: resolvedPalette.mutedText }}>
                      {s.cadence} · Avg {formatINR(s.averageAmountPaise)} · Next {s.nextExpectedDate}
                    </Text>
                  </View>
                ))
              )}
            </View>
          )}

          {filterTab === "all" && (
            <>
              <TextInput
                placeholder="Search transactions..."
                placeholderTextColor={resolvedPalette.mutedText}
                value={search}
                onChangeText={setSearch}
                style={[
                  styles.searchInput,
                  {
                    backgroundColor: resolvedPalette.surface,
                    borderColor: resolvedPalette.border,
                    color: resolvedPalette.ink,
                  },
                ]}
              />
              <Text style={[styles.hintText, { color: resolvedPalette.mutedText }]}>
                Tip: Swipe left or long-press any item for confirmed deletion.
              </Text>
              {items.map((item) => (
                <SwipeableTransactionRow
                  key={item.id}
                  title={item.title}
                  subtitle={item.date}
                  amountLabel={`${item.kind === "income" ? "+" : "-"}${formatINR(item.amountPaise)}`}
                  amountColor={
                    item.kind === "income"
                      ? resolvedPalette.semantic.sustainable.text
                      : resolvedPalette.ink
                  }
                  palette={resolvedPalette}
                  disableMotion={reduceMotion}
                  onConfirmDelete={() =>
                    item.kind === "income" ? void deleteIncome(item.id) : void deleteExpense(item.id)
                  }
                />
              ))}
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <GestureBottomSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Add Synthetic Transaction"
        palette={resolvedPalette}
        disableMotion={reduceMotion}
      >
        <View style={styles.row}>
          {(["income", "expense"] as const).map((k) => (
            <TouchableOpacity
              key={k}
              onPress={() => setKind(k)}
              style={[
                styles.chip,
                {
                  backgroundColor: kind === k ? resolvedPalette.primary : resolvedPalette.bg,
                  borderColor: resolvedPalette.border,
                },
              ]}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "700",
                  textTransform: "capitalize",
                  color: kind === k ? resolvedPalette.onPrimary : resolvedPalette.ink,
                }}
              >
                {k}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        {errorMsg && (
          <Text style={{ fontSize: 12, color: resolvedPalette.semantic.stress.text }}>{errorMsg}</Text>
        )}
        <TextInput
          keyboardType="numeric"
          placeholder="Amount (₹)"
          value={amountStr}
          onChangeText={setAmountStr}
          style={[
            styles.input,
            { backgroundColor: resolvedPalette.bg, borderColor: resolvedPalette.border, color: resolvedPalette.ink },
          ]}
        />
        <TextInput
          placeholder={kind === "income" ? "Income Source" : "Expense Note"}
          value={label}
          onChangeText={setLabel}
          style={[
            styles.input,
            { backgroundColor: resolvedPalette.bg, borderColor: resolvedPalette.border, color: resolvedPalette.ink },
          ]}
        />
        <TouchableOpacity
          onPress={() => void handleSave()}
          style={[styles.primaryBtn, { backgroundColor: resolvedPalette.primary }]}
        >
          <Text style={{ color: resolvedPalette.onPrimary, fontSize: 13, fontWeight: "700" }}>
            Save & Sync to Cloud
          </Text>
        </TouchableOpacity>
      </GestureBottomSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 16, gap: 10, paddingBottom: 32 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 22, fontWeight: "700" },
  addFab: { borderRadius: 12, paddingHorizontal: 14, minHeight: 40, justifyContent: "center" },
  row: { flexDirection: "row", gap: 8 },
  chip: { flex: 1, minHeight: 40, borderRadius: 10, borderWidth: 1, justifyContent: "center", alignItems: "center" },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 8 },
  cardTitle: { fontSize: 15, fontWeight: "700" },
  metaText: { fontSize: 11, lineHeight: 16 },
  statLine: { fontSize: 13, fontWeight: "700", fontVariant: ["tabular-nums"] },
  subRow: { borderRadius: 10, padding: 10, gap: 2 },
  searchInput: { borderRadius: 12, borderWidth: 1, padding: 12, fontSize: 13 },
  hintText: { fontSize: 11 },
  input: { borderRadius: 10, borderWidth: 1, padding: 11, fontSize: 14 },
  primaryBtn: { borderRadius: 12, minHeight: 46, justifyContent: "center", alignItems: "center" },
});
