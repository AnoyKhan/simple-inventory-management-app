import { useEffect, useMemo, useState } from "react";
import { AppState, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import CategorySummary from "@/components/CategorySummary";
import MonthlyBestSellers from "@/components/MonthlyBestSellers";
import MonthlyFinancialAnalytics from "@/components/MonthlyFinancialAnalytics";
import {
    EmptyState,
    PrimaryButton,
    Screen,
    SectionTitle,
    StatCard,
    colors,
} from "@/components/InventoryUI";
import { useInventory } from "@/context/InventoryContext";
import { formatBdtFromCents } from "@/utils/currency";
import {
    getCategorySummaries,
    getInventoryInsights,
    getInventoryStats,
} from "@/utils/inventoryAnalytics";
import {
  getBangladeshGreeting,
  millisecondsUntilNextGreetingChange,
} from "@/utils/greeting";

export default function TabOneScreen() {
  const [greeting, setGreeting] = useState(() => getBangladeshGreeting());
  const {
    products,
    transactions,
    customers,
    loading,
    error,
    refreshProducts,
  } = useInventory();

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;

    const clearGreetingTimer = () => {
      if (timer !== undefined) {
        clearTimeout(timer);
        timer = undefined;
      }
    };

    const updateGreetingAndSchedule = () => {
      const now = new Date();
      setGreeting(getBangladeshGreeting(now));
      timer = setTimeout(
        updateGreetingAndSchedule,
        millisecondsUntilNextGreetingChange(now),
      );
    };

    updateGreetingAndSchedule();
    const appStateSubscription = AppState.addEventListener(
      "change",
      (nextAppState) => {
        clearGreetingTimer();
        if (nextAppState === "active") updateGreetingAndSchedule();
      },
    );

    return () => {
      clearGreetingTimer();
      appStateSubscription.remove();
    };
  }, []);

  const stats = useMemo(() => getInventoryStats(products), [products]);
  const categories = useMemo(() => getCategorySummaries(products), [products]);
  const insights = useMemo(
    () => getInventoryInsights(stats, categories, transactions),
    [categories, stats, transactions],
  );
  const maximumCategoryUnits = Math.max(
    ...categories.map((category) => category.totalUnits),
    0,
  );
  const outstandingDue = customers.reduce(
    (total, customer) => total + customer.outstandingDueCents,
    0,
  );

  return (
    <Screen>
      <SafeAreaView edges={["top"]} style={styles.safeArea}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        >
          <Text style={styles.eyebrow}>INVENTORY MANAGER</Text>
          <Text style={styles.title}>{greeting}</Text>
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
          {loading || error ? null : products.length === 0 ? (
            <View style={styles.emptySection}>
              <EmptyState message="No products yet" />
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
                <View style={styles.statRow}>
                  <StatCard
                    label="Outstanding Due"
                    value={formatBdtFromCents(outstandingDue)}
                    accent="#A15C00"
                  />
                </View>
              </View>
              <MonthlyFinancialAnalytics />
              <MonthlyBestSellers />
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
  scroll: { flex: 1 },
  content: { flexGrow: 1, paddingBottom: 30, paddingTop: 26 },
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
  statRow: { flexDirection: "row", gap: 8, marginBottom: 8 },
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
});
