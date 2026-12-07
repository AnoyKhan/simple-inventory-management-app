import { router, useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  PrimaryButton,
  InputField,
  Screen,
  SectionTitle,
  StockBadge,
  colors,
} from "@/components/InventoryUI";
import TransactionCard from "@/components/TransactionCard";
import { useInventory } from "@/context/InventoryContext";
import { formatBdt } from "@/utils/currency";
import { backOrReplace } from "@/utils/navigation";

export default function ProductDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    loading,
    error,
    getProduct,
    getStockStatus,
    getTransactionsForProduct,
    deleteProduct,
  } = useInventory();
  const product = getProduct(id);
  const [transactionFilter, setTransactionFilter] = useState<"ALL" | "IN" | "OUT" | "DAMAGE">("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [oldestFirst, setOldestFirst] = useState(false);
  const toDateInputRef = useRef<TextInput | null>(null);
  if (loading)
    return (
      <Screen>
        <Text style={styles.missing}>Loading inventory...</Text>
      </Screen>
    );
  if (error)
    return (
      <Screen>
        <Text style={styles.missing}>{error}</Text>
      </Screen>
    );
  if (!product)
    return (
      <Screen>
        <Text style={styles.missing}>Product not found.</Text>
      </Screen>
    );
  const status = getStockStatus(product);
  const allTransactions = getTransactionsForProduct(product.id);
  const filteredTransactions = allTransactions
    .filter((transaction) => {
      const day = transaction.createdAt.slice(0, 10);
      return (
        (transactionFilter === "ALL" || transaction.type === transactionFilter) &&
        (!fromDate || day >= fromDate) &&
        (!toDate || day <= toDate)
      );
    })
    .sort((a, b) =>
      oldestFirst
        ? a.createdAt.localeCompare(b.createdAt)
        : b.createdAt.localeCompare(a.createdAt),
    )
  const recentTransactions = filteredTransactions.slice(0, 5);
  return (
    <Screen>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
      >
        <View style={styles.hero}>
          <View style={styles.icon}>
            <Text style={styles.iconText}>{product.name.charAt(0)}</Text>
          </View>
          <Text style={styles.name}>{product.name}</Text>
          <Text style={styles.category}>{product.category}</Text>
          <StockBadge status={status} />
        </View>
        <View style={styles.details}>
          <Detail label="Price" value={formatBdt(product.price)} />
          <Detail
            label="Purchase cost"
            value={
              product.purchaseCost == null
                ? "Unavailable"
                : formatBdt(product.purchaseCost)
            }
          />
          <Detail
            label="Current quantity"
            value={`${product.quantity} units`}
          />
          <Detail
            label="Low stock threshold"
            value={`${product.lowStockThreshold} units`}
          />
        </View>
        <PrimaryButton
          title="Edit Product"
          onPress={() => router.push(`/edit/${product.id}`)}
        />
        <View style={styles.row}>
          <View style={styles.half}>
            <PrimaryButton
              title="Stock In"
              onPress={() => router.push(`/stock-in/${product.id}`)}
            />
          </View>
          <View style={styles.half}>
            <PrimaryButton
              title="Stock Out"
              onPress={() => router.push(`/stock-out/${product.id}`)}
              secondary
            />
          </View>
        </View>
        <PrimaryButton
          title="Record Damage"
          onPress={() =>
            router.push({
              pathname: "/stock-damage/[id]",
              params: { id: product.id },
            })
          }
          secondary
        />
        <PrimaryButton
          title="Delete Product"
          onPress={() =>
            Alert.alert(
              "Delete product?",
              "This removes the product from your local inventory.",
              [
                { text: "Cancel", style: "cancel" },
                {
                  text: "Delete",
                  style: "destructive",
                  onPress: async () => {
                    try {
                      await deleteProduct(product.id);
                      backOrReplace("/products");
                    } catch (cause) {
                      console.error("Unable to delete product", cause);
                      Alert.alert(
                        "Unable to delete product",
                        "Please try again.",
                      );
                    }
                  },
                },
              ],
            )
          }
          danger
        />
        <View style={styles.transactionsHeader}>
          <SectionTitle>Recent Transactions</SectionTitle>
          <Text
            style={styles.historyLink}
            onPress={() =>
              router.push({
                pathname: "/transactions",
                params: { productId: product.id },
              })
            }
          >
            View All History
          </Text>
        </View>
        <View style={styles.filterRow}>
          {[
            ["ALL", "All"],
            ["IN", "Stock In"],
            ["OUT", "Stock Out"],
            ["DAMAGE", "Damage"],
          ].map(([value, label]) => (
            <Pressable
              key={value}
              onPress={() => setTransactionFilter(value as typeof transactionFilter)}
              style={[styles.filter, transactionFilter === value && styles.activeFilter]}
            >
              <Text style={[styles.filterText, transactionFilter === value && styles.activeFilterText]}>
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.dateRow}>
          <View style={styles.dateField}>
            <InputField
              label="From (YYYY-MM-DD)"
              value={fromDate}
              onChangeText={setFromDate}
              placeholder="Optional"
              nextInputRef={toDateInputRef}
            />
          </View>
          <View style={styles.dateField}>
            <InputField
              label="To (YYYY-MM-DD)"
              value={toDate}
              onChangeText={setToDate}
              placeholder="Optional"
              inputRef={toDateInputRef}
            />
          </View>
        </View>
        <View style={styles.filterActions}>
          <PrimaryButton
            title={oldestFirst ? "Oldest first" : "Newest first"}
            onPress={() => setOldestFirst((value) => !value)}
            secondary
          />
          <PrimaryButton
            title="Clear"
            onPress={() => {
              setTransactionFilter("ALL");
              setFromDate("");
              setToDate("");
              setOldestFirst(false);
            }}
            secondary
          />
        </View>
        <Text style={styles.count}>
          {filteredTransactions.length} matching transaction
          {filteredTransactions.length === 1 ? "" : "s"}
          {filteredTransactions.length > 5 ? " · Showing the 5 most recent" : ""}
        </Text>
        {recentTransactions.length > 0 ? (
          recentTransactions.map((transaction) => (
            <TransactionCard key={transaction.id} transaction={transaction} />
          ))
        ) : (
          <Text style={styles.noTransactions}>No transactions yet.</Text>
        )}
      </ScrollView>
    </Screen>
  );
}
function Detail({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detail}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}
const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { flexGrow: 1, paddingBottom: 30, paddingTop: 22 },
  hero: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 24,
  },
  icon: {
    alignItems: "center",
    backgroundColor: colors.primarySoft,
    borderRadius: 30,
    height: 60,
    justifyContent: "center",
    width: 60,
  },
  iconText: { color: colors.primary, fontSize: 25, fontWeight: "800" },
  name: {
    color: colors.ink,
    fontSize: 24,
    fontWeight: "800",
    marginTop: 14,
    textAlign: "center",
  },
  category: { color: colors.muted, marginBottom: 14, marginTop: 5 },
  details: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    marginVertical: 16,
    paddingHorizontal: 16,
  },
  detail: {
    borderBottomColor: colors.line,
    borderBottomWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 17,
  },
  detailLabel: { color: colors.muted, fontSize: 14 },
  detailValue: { color: colors.ink, fontSize: 15, fontWeight: "700" },
  row: { flexDirection: "row", gap: 10, marginVertical: 10 },
  half: { flex: 1 },
  transactionsHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 4,
  },
  historyLink: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 14,
  },
  noTransactions: { color: colors.muted, marginBottom: 18 },
  filterRow: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginBottom: 8 },
  filter: { backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 9, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 8 },
  activeFilter: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterText: { color: colors.ink, fontSize: 12, fontWeight: "700" },
  activeFilterText: { color: "#FFFFFF" },
  dateRow: { flexDirection: "row", gap: 8 },
  dateField: { flex: 1, minWidth: 0 },
  filterActions: { flexDirection: "row", gap: 8, marginBottom: 8 },
  count: { color: colors.muted, fontSize: 13, marginBottom: 10 },
  missing: { color: colors.ink, fontSize: 18, paddingTop: 30 },
});
