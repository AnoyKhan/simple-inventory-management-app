import { router } from "expo-router";
import { useMemo } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import CategorySummary from "@/components/CategorySummary";
import {
    EmptyState,
    PrimaryButton,
    ProductCard,
    Screen,
    SectionTitle,
    StatCard,
    colors,
} from "@/components/InventoryUI";
import TransactionCard from "@/components/TransactionCard";
import { useInventory } from "@/context/InventoryContext";
import {
    getCategorySummaries,
    getInventoryInsights,
    getInventoryStats,
} from "@/utils/inventoryAnalytics";

export default function TabOneScreen() {
  const {
    products,
    transactions,
    loading,
    error,
    getStockStatus,
    refreshProducts,
  } = useInventory();
  const stats = useMemo(() => getInventoryStats(products), [products]);
  const categories = useMemo(() => getCategorySummaries(products), [products]);
  const insights = useMemo(
    () => getInventoryInsights(stats, categories, transactions),
    [categories, stats, transactions],
  );
  const recentTransactions = transactions.slice(0, 5);
  const maximumCategoryUnits = Math.max(
    ...categories.map((category) => category.totalUnits),
    0,
  );

  return (
    <Screen>
      <SafeAreaView edges={["top"]} style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.eyebrow}>INVENTORY MANAGER</Text>
          <Text style={styles.title}>Good morning</Text>
          <Text style={styles.subtitle}>Here is your shop at a glance.</Text>
          {loading ? (
            <Text style={styles.status}>Loading inventory...</Text>
          ) : null}
          {error ? <Text style={styles.status}>{error}</Text> : null}
          {error ? (
            <PrimaryButton
              title="Retry"
              onPress={() => void refreshProducts()}
              secondary
            />
          ) : null}
          <SectionTitle>Quick Actions</SectionTitle>
          <View style={styles.actions}>
            <PrimaryButton
              title="Add Product"
              onPress={() => router.push("/add")}
            />
            <PrimaryButton
              title="View Products"
              onPress={() => router.push("/products")}
              secondary
            />
            <PrimaryButton
              title="Transaction History"
              onPress={() => router.push("/transactions")}
              secondary
            />
          </View>
          {loading || error ? null : products.length === 0 ? (
            <View style={styles.emptySection}>
              <EmptyState message="No products yet" />
              <PrimaryButton
                title="Add Product"
                onPress={() => router.push("/add")}
              />
            </View>
          ) : (
            <>
              <View style={styles.stats}>
                <View style={styles.statRow}>
                  <StatCard
                    label="Total Products"
                    value={stats.totalProducts}
                    accent={colors.primary}
                  />
                  <StatCard
                    label="Total Stock"
                    value={stats.totalStock}
                    accent="#D98B37"
                  />
                </View>
                <View style={styles.statRow}>
                  <StatCard
                    label="Low Stock"
                    value={stats.lowStock}
                    accent="#D65B4A"
                  />
                  <StatCard
                    label="Out of Stock"
                    value={stats.outOfStock}
                    accent="#8B5E3C"
                  />
                </View>
              </View>
              <View style={styles.recentHeader}>
                <SectionTitle>Recent Products</SectionTitle>
                <Text
                  style={styles.link}
                  onPress={() => router.push("/products")}
                >
                  See all
                </Text>
              </View>
              {products.slice(0, 3).map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  status={getStockStatus(product)}
                  onPress={() => router.push(`/product/${product.id}`)}
                />
              ))}
              <View style={styles.sectionHeader}>
                <SectionTitle>Recent Transactions</SectionTitle>
                <Text
                  style={styles.link}
                  onPress={() => router.push("/transactions")}
                >
                  View All
                </Text>
              </View>
              {recentTransactions.length > 0 ? (
                recentTransactions.map((transaction) => (
                  <TransactionCard
                    key={transaction.id}
                    transaction={transaction}
                  />
                ))
              ) : (
                <Text style={styles.emptyText}>No transactions yet</Text>
              )}
              <SectionTitle>Inventory by Category</SectionTitle>
              {categories.map((category) => (
                <CategorySummary
                  key={category.name}
                  category={category}
                  maximumUnits={maximumCategoryUnits}
                />
              ))}
              <SectionTitle>Inventory Insights</SectionTitle>
              <View style={styles.insights}>
                {insights.map((insight) => (
                  <Text key={insight} style={styles.insight}>
                    {insight}
                  </Text>
                ))}
              </View>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  content: { paddingBottom: 30, paddingTop: 26 },
  eyebrow: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
  title: { color: colors.ink, fontSize: 30, fontWeight: "800", marginTop: 8 },
  subtitle: { color: colors.muted, fontSize: 15, marginTop: 6 },
  status: { color: colors.muted, fontSize: 14, marginTop: 14 },
  stats: { marginBottom: 30, marginTop: 24 },
  statRow: { flexDirection: "row", marginBottom: 8 },
  actions: { gap: 10, marginBottom: 28 },
  emptySection: { marginBottom: 24 },
  emptyText: { color: colors.muted, marginBottom: 18 },
  sectionHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  insights: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    marginBottom: 20,
    padding: 15,
  },
  insight: { color: colors.ink, fontSize: 14, lineHeight: 21, marginBottom: 6 },
  recentHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  link: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 14,
  },
});
