import { Stack, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";

import { EmptyState, Screen, colors } from "@/components/InventoryUI";
import TransactionCard from "@/components/TransactionCard";
import { useInventory } from "@/context/InventoryContext";
import { StockTransactionType } from "@/types/product";

type Filter = "ALL" | StockTransactionType;

export default function TransactionsScreen() {
  const { productId } = useLocalSearchParams<{ productId?: string }>();
  const { transactions, loading, error } = useInventory();
  const [filter, setFilter] = useState<Filter>("ALL");
  const filteredTransactions = useMemo(
    () =>
      transactions.filter(
        (transaction) =>
          (!productId || transaction.productId === productId) &&
          (filter === "ALL" || transaction.type === filter),
      ),
    [filter, productId, transactions],
  );

  return (
    <Screen>
      <Stack.Screen options={{ title: "Transaction History" }} />
      <FlatList
        data={filteredTransactions}
        keyExtractor={(transaction) => transaction.id}
        renderItem={({ item }) => <TransactionCard transaction={item} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.filters}>
              <FilterButton
                label="All"
                active={filter === "ALL"}
                onPress={() => setFilter("ALL")}
              />
              <FilterButton
                label="Stock In"
                active={filter === "IN"}
                onPress={() => setFilter("IN")}
              />
              <FilterButton
                label="Stock Out"
                active={filter === "OUT"}
                onPress={() => setFilter("OUT")}
              />
              <FilterButton
                label="Damage"
                active={filter === "DAMAGE"}
                onPress={() => setFilter("DAMAGE")}
              />
            </View>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <Text style={styles.status}>Loading transactions...</Text>
          ) : error ? (
            <Text style={styles.status}>{error}</Text>
          ) : (
            <EmptyState message="No transactions yet" />
          )
        }
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      />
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
  list: { paddingBottom: 28, paddingTop: 18 },
  header: { marginBottom: 16 },
  filters: { flexDirection: "row", gap: 8 },
  filter: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  activeFilter: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterText: { color: colors.ink, fontSize: 13, fontWeight: "700" },
  activeFilterText: { color: "#FFFFFF" },
  status: { color: colors.muted, fontSize: 14, paddingVertical: 50 },
});
