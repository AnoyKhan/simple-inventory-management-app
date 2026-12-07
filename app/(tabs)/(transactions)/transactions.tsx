import { useLocalSearchParams } from "expo-router";
import { useMemo, useRef, useState } from "react";
import {
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState, Screen, SearchBar, colors } from "@/components/InventoryUI";
import TransactionCard from "@/components/TransactionCard";
import { useInventory } from "@/context/InventoryContext";
import { StockTransactionType } from "@/types/product";

type Filter =
  | "ALL"
  | "CUSTOMER_SALE"
  | "DIRECT_SALE"
  | StockTransactionType;
type DateFilter =
  | "ALL"
  | "TODAY"
  | "LAST_7"
  | "LAST_30"
  | "CUSTOM";

function startOfToday() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function dateInputToTimestamp(value: string, endOfDay = false) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  if (endOfDay) date.setHours(23, 59, 59, 999);
  return date;
}

export default function TransactionsScreen() {
  const { productId } = useLocalSearchParams<{ productId?: string }>();
  const { transactions, loading, error } = useInventory();
  const [filter, setFilter] = useState<Filter>("ALL");
  const [dateFilter, setDateFilter] = useState<DateFilter>("ALL");
  const [search, setSearch] = useState("");
  const [customOpen, setCustomOpen] = useState(false);
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [appliedStart, setAppliedStart] = useState("");
  const [appliedEnd, setAppliedEnd] = useState("");
  const [customError, setCustomError] = useState("");
  const customEndInputRef = useRef<TextInput | null>(null);
  const filteredTransactions = useMemo(
    () => {
      const now = new Date();
      const today = startOfToday();
      const startOfLast7 = new Date(today);
      startOfLast7.setDate(startOfLast7.getDate() - 6);
      const startOfLast30 = new Date(today);
      startOfLast30.setDate(startOfLast30.getDate() - 29);
      const customStartDate = dateInputToTimestamp(appliedStart);
      const customEndDate = dateInputToTimestamp(appliedEnd, true);

      return transactions.filter((transaction) => {
        if (productId && transaction.productId !== productId) return false;
        if (filter === "CUSTOMER_SALE") {
          if (transaction.type !== "OUT" || transaction.source !== "SALE") {
            return false;
          }
        } else if (filter === "DIRECT_SALE") {
          if (
            transaction.type !== "OUT" ||
            transaction.source !== "DIRECT_STOCK_OUT"
          ) {
            return false;
          }
        } else if (filter === "OUT") {
          if (transaction.type !== "OUT" || transaction.source !== "GENERAL") {
            return false;
          }
        } else if (filter !== "ALL" && transaction.type !== filter) {
          return false;
        }
        if (
          search.trim() &&
          !transaction.productName
            .toLowerCase()
            .includes(search.trim().toLowerCase())
        ) {
          return false;
        }

        const transactionDate = new Date(transaction.createdAt);
        if (Number.isNaN(transactionDate.getTime())) return dateFilter === "ALL";
        if (dateFilter === "TODAY") {
          return transactionDate >= today &&
            transactionDate < new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
        }
        if (dateFilter === "LAST_7") return transactionDate >= startOfLast7;
        if (dateFilter === "LAST_30") return transactionDate >= startOfLast30;
        if (dateFilter === "CUSTOM") {
          return (
            customStartDate !== null &&
            customEndDate !== null &&
            transactionDate >= customStartDate &&
            transactionDate <= customEndDate
          );
        }
        return dateFilter === "ALL";
      });
    },
    [appliedEnd, appliedStart, dateFilter, filter, productId, search, transactions],
  );

  const resetFilters = () => {
    setFilter("ALL");
    setDateFilter("ALL");
    setSearch("");
    setAppliedStart("");
    setAppliedEnd("");
    setCustomStart("");
    setCustomEnd("");
    setCustomError("");
  };

  const applyCustomDates = () => {
    const start = dateInputToTimestamp(customStart);
    const end = dateInputToTimestamp(customEnd, true);
    if (!start || !end) {
      setCustomError("Enter valid start and end dates.");
      return;
    }
    if (start > end) {
      setCustomError("Start date must be on or before the end date.");
      return;
    }
    setAppliedStart(customStart);
    setAppliedEnd(customEnd);
    setDateFilter("CUSTOM");
    setCustomError("");
    setCustomOpen(false);
  };

  return (
    <Screen>
      <SafeAreaView edges={["top", "bottom"]} style={styles.safeArea}>
        <FlatList
          data={filteredTransactions}
          keyExtractor={(transaction) => transaction.id}
          renderItem={({ item }) => <TransactionCard transaction={item} />}
          ListHeaderComponent={
            <View style={styles.header}>
              <SearchBar value={search} onChangeText={setSearch} />
              <Text style={styles.filterLabel}>Transaction Type</Text>
              <View style={styles.filters}>
                <FilterButton label="All" active={filter === "ALL"} onPress={() => setFilter("ALL")} />
                <FilterButton label="Stock In" active={filter === "IN"} onPress={() => setFilter("IN")} />
                <FilterButton label="Stock Out" active={filter === "OUT"} onPress={() => setFilter("OUT")} />
                <FilterButton label="Customer Sale" active={filter === "CUSTOMER_SALE"} onPress={() => setFilter("CUSTOMER_SALE")} />
                <FilterButton label="Direct Sale" active={filter === "DIRECT_SALE"} onPress={() => setFilter("DIRECT_SALE")} />
                <FilterButton label="Damage" active={filter === "DAMAGE"} onPress={() => setFilter("DAMAGE")} />
              </View>
              <Text style={styles.filterLabel}>Date Range</Text>
              <View style={styles.filters}>
                <FilterButton label="All Time" active={dateFilter === "ALL"} onPress={() => setDateFilter("ALL")} />
                <FilterButton label="Today" active={dateFilter === "TODAY"} onPress={() => setDateFilter("TODAY")} />
                <FilterButton label="Last 7 Days" active={dateFilter === "LAST_7"} onPress={() => setDateFilter("LAST_7")} />
                <FilterButton label="Last 30 Days" active={dateFilter === "LAST_30"} onPress={() => setDateFilter("LAST_30")} />
                <FilterButton
                  label={dateFilter === "CUSTOM" ? `${appliedStart} – ${appliedEnd}` : "Custom"}
                  active={dateFilter === "CUSTOM"}
                  onPress={() => {
                    Keyboard.dismiss();
                    setCustomOpen(true);
                  }}
                />
              </View>
              <Pressable accessibilityRole="button" onPress={resetFilters} style={styles.resetButton}>
                <Text style={styles.resetText}>Clear Filters</Text>
              </Pressable>
            </View>
          }
          ListEmptyComponent={
            loading ? (
              <Text style={styles.status}>Loading transactions...</Text>
            ) : error ? (
              <Text style={styles.status}>{error}</Text>
            ) : (
              <EmptyState
                message={
                  transactions.length === 0
                    ? "No transactions yet"
                    : "No transactions match the selected filters."
                }
              />
            )
          }
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        />
      </SafeAreaView>
      <Modal
        visible={customOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCustomOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close custom date range"
            onPress={() => setCustomOpen(false)}
            style={StyleSheet.absoluteFill}
          />
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            pointerEvents="box-none"
            style={styles.modalKeyboard}
          >
            <ScrollView
              contentContainerStyle={styles.modalScrollContent}
              keyboardDismissMode="interactive"
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              style={styles.modalScroll}
            >
              <View style={styles.modalCard}>
                <Text style={styles.modalTitle}>Custom date range</Text>
                <Text style={styles.inputLabel}>Start date</Text>
                <TextInput
                  value={customStart}
                  onChangeText={setCustomStart}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.muted}
                  style={styles.dateInput}
                  autoCapitalize="none"
                  returnKeyType="next"
                  submitBehavior="submit"
                  onSubmitEditing={() => customEndInputRef.current?.focus()}
                />
                <Text style={styles.inputLabel}>End date</Text>
                <TextInput
                  value={customEnd}
                  onChangeText={setCustomEnd}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.muted}
                  style={styles.dateInput}
                  autoCapitalize="none"
                  ref={customEndInputRef}
                  returnKeyType="done"
                  submitBehavior="blurAndSubmit"
                />
                {customError ? (
                  <Text style={styles.modalError}>{customError}</Text>
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  onPress={applyCustomDates}
                  style={styles.applyButton}
                >
                  <Text style={styles.applyText}>Apply Range</Text>
                </Pressable>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </Screen>
  );
}

function FilterButton({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.filter, active && styles.activeFilter]}
    >
      <Text style={[styles.filterText, active && styles.activeFilterText]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  list: { paddingBottom: 28, paddingTop: 18 },
  header: { marginBottom: 16 },
  filterLabel: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 7,
  },
  filters: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
    marginBottom: 10,
  },
  filter: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 10,
    borderWidth: 1,
    maxWidth: "100%",
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  activeFilter: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterText: { color: colors.ink, fontSize: 13, fontWeight: "700" },
  activeFilterText: { color: "#FFFFFF" },
  resetButton: {
    alignItems: "center",
    alignSelf: "flex-start",
    borderBottomColor: colors.primary,
    borderBottomWidth: 1,
    marginBottom: 4,
    paddingVertical: 6,
  },
  resetText: { color: colors.primary, fontSize: 13, fontWeight: "700" },
  status: { color: colors.muted, fontSize: 14, paddingVertical: 50 },
  modalBackdrop: {
    backgroundColor: "rgba(0,0,0,0.35)",
    flex: 1,
    paddingHorizontal: 24,
  },
  modalKeyboard: { alignItems: "center", flex: 1, justifyContent: "center" },
  modalScroll: { flexGrow: 0, maxHeight: "100%", width: "100%" },
  modalScrollContent: { paddingVertical: 12 },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    maxWidth: 420,
    padding: 18,
    width: "100%",
  },
  modalTitle: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 12,
  },
  inputLabel: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 6,
  },
  dateInput: {
    borderColor: colors.line,
    borderRadius: 10,
    borderWidth: 1,
    color: colors.ink,
    fontSize: 16,
    height: 48,
    marginBottom: 10,
    paddingHorizontal: 12,
  },
  modalError: {
    color: colors.danger,
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 8,
  },
  applyButton: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 10,
    minHeight: 48,
    justifyContent: "center",
  },
  applyText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
});
