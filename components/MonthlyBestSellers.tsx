import { useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors } from "@/components/InventoryUI";
import { useInventory } from "@/context/InventoryContext";
import { MonthlyBestSeller } from "@/database/productRepository";

function monthStart(value: Date) {
  return new Date(value.getFullYear(), value.getMonth(), 1);
}

function monthLabel(value: Date) {
  return value.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
}

function monthBoundary(value: Date, monthOffset = 0) {
  return new Date(
    value.getFullYear(),
    value.getMonth() + monthOffset,
    1,
  ).toISOString();
}

export default function MonthlyBestSellers() {
  const { getMonthlyBestSellers, salesRevision } = useInventory();
  const [selectedMonth, setSelectedMonth] = useState(() => monthStart(new Date()));
  const [sales, setSales] = useState<MonthlyBestSeller[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const currentMonth = useMemo(() => monthStart(new Date()), []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoading(true);
      void getMonthlyBestSellers(
        monthBoundary(selectedMonth),
        monthBoundary(selectedMonth, 1),
      )
        .then((result) => {
          if (active) {
            setSales(result);
            setError(null);
          }
        })
        .catch((cause: unknown) => {
          console.error("Unable to load monthly best sellers", cause);
          if (active) setError("Unable to load sales for this month.");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }, [getMonthlyBestSellers, salesRevision, selectedMonth]),
  );

  const maximum = Math.max(...sales.map((item) => item.quantity), 1);
  const canGoForward = selectedMonth < currentMonth;

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text style={styles.title}>Monthly Best-Selling Products</Text>
        <View style={styles.monthControls}>
          <Pressable
            accessibilityLabel="Previous month"
            onPress={() =>
              setSelectedMonth(
                (value) => new Date(value.getFullYear(), value.getMonth() - 1, 1),
              )
            }
            style={styles.arrow}
          >
            <Text style={styles.arrowText}>‹</Text>
          </Pressable>
          <Text style={styles.month}>{monthLabel(selectedMonth)}</Text>
          <Pressable
            accessibilityLabel="Next month"
            disabled={!canGoForward}
            onPress={() =>
              setSelectedMonth(
                (value) => new Date(value.getFullYear(), value.getMonth() + 1, 1),
              )
            }
            style={[styles.arrow, !canGoForward && styles.disabled]}
          >
            <Text style={styles.arrowText}>›</Text>
          </Pressable>
        </View>
      </View>
      <View style={styles.card}>
        {loading ? <Text style={styles.empty}>Loading sales...</Text> : null}
        {!loading && error ? <Text style={styles.empty}>{error}</Text> : null}
        {!loading && !error && sales.length === 0 ? (
          <Text style={styles.empty}>No sales recorded for this month.</Text>
        ) : null}
        {!loading && !error
          ? sales.map((item) => (
              <View key={item.productName} style={styles.row}>
                <View style={styles.rowHeader}>
                  <Text style={styles.productName} numberOfLines={1}>
                    {item.productName}
                  </Text>
                  <Text style={styles.quantity}>{item.quantity} sold</Text>
                </View>
                <View style={styles.track}>
                  <View
                    style={[styles.bar, { width: `${(item.quantity / maximum) * 100}%` }]}
                  />
                </View>
              </View>
            ))
          : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: 24 },
  header: { marginBottom: 14 },
  title: { color: colors.ink, fontSize: 20, fontWeight: "700" },
  monthControls: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
  },
  arrow: {
    alignItems: "center",
    backgroundColor: colors.primarySoft,
    borderRadius: 8,
    height: 32,
    justifyContent: "center",
    width: 32,
  },
  arrowText: { color: colors.primary, fontSize: 24, lineHeight: 26 },
  disabled: { opacity: 0.35 },
  month: { color: colors.ink, fontSize: 15, fontWeight: "700" },
  card: { backgroundColor: colors.surface, borderRadius: 14, padding: 15 },
  row: { marginBottom: 14 },
  rowHeader: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  productName: { color: colors.ink, flex: 1, fontSize: 14, fontWeight: "700", marginRight: 10 },
  quantity: { color: colors.primary, fontSize: 13, fontWeight: "800" },
  track: { backgroundColor: colors.primarySoft, borderRadius: 4, height: 8, marginTop: 7, overflow: "hidden" },
  bar: { backgroundColor: colors.primary, borderRadius: 4, height: "100%" },
  empty: { color: colors.muted, paddingVertical: 18, textAlign: "center" },
});
