import { useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { StatCard, colors } from "@/components/InventoryUI";
import { useInventory } from "@/context/InventoryContext";
import {
  MonthlyFinancialSummary,
  MonthlyRevenuePoint,
} from "@/database/productRepository";
import { formatBdtFromCents } from "@/utils/currency";

const startOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);

export default function MonthlyFinancialAnalytics() {
  const {
    getMonthlyFinancialSummary,
    getMonthlyRevenueTrend,
    financialRevision,
  } = useInventory();
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [summary, setSummary] = useState<MonthlyFinancialSummary | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [trend, setTrend] = useState<MonthlyRevenuePoint[]>([]);
  const currentMonth = startOfMonth(new Date());
  const end = useMemo(
    () => new Date(month.getFullYear(), month.getMonth() + 1, 1),
    [month],
  );
  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoading(true);
      void Promise.all([
        getMonthlyFinancialSummary(month.toISOString(), end.toISOString()),
        getMonthlyRevenueTrend(end.toISOString()),
      ])
        .then(([value, revenueTrend]) => {
          if (active) {
            setSummary(value);
            setTrend(revenueTrend);
            setError("");
          }
        })
        .catch((cause) => {
          if (active) {
            setError(
              cause instanceof Error
                ? cause.message
                : "Unable to load financial data.",
            );
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }, [
      end,
      financialRevision,
      getMonthlyFinancialSummary,
      getMonthlyRevenueTrend,
      month,
    ]),
  );
  const canGoForward = month < currentMonth;
  const changeMonth = (offset: number) => {
    setSummary(null);
    setLoading(true);
    setMonth((value) => new Date(value.getFullYear(), value.getMonth() + offset, 1));
  };
  return (
    <View style={styles.section}>
      <Text style={styles.title}>Monthly Sales & Finance</Text>
      <View style={styles.controls}>
        <Pressable
          accessibilityLabel="Previous month"
          onPress={() => changeMonth(-1)}
          style={styles.arrow}
        >
          <Text style={styles.arrowText}>‹</Text>
        </Pressable>
        <Text style={styles.month}>{month.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</Text>
        <Pressable
          accessibilityLabel="Next month"
          disabled={!canGoForward}
          onPress={() => changeMonth(1)}
          style={[styles.arrow, !canGoForward && styles.disabled]}
        >
          <Text style={styles.arrowText}>›</Text>
        </Pressable>
      </View>
      {loading ? <Text style={styles.empty}>Loading financial data...</Text> : null}
      {!loading && error ? <Text style={styles.empty}>{error}</Text> : null}
      {!loading && !error && summary && summary.salesTransactions === 0 ? (
        <Text style={styles.empty}>No customer sales recorded for this month.</Text>
      ) : null}
      {!loading && !error && summary && summary.salesTransactions > 0 ? (
        <View style={styles.grid}>
          <View style={styles.row}>
            <StatCard label="Revenue" value={formatBdtFromCents(summary.revenueCents)} accent={colors.primary} />
            <StatCard
              label="Purchase Cost"
              value={summary.costCents == null ? "Unavailable" : formatBdtFromCents(summary.costCents)}
              accent="#D98B37"
            />
          </View>
          <View style={styles.row}>
            <StatCard
              label="Profit"
              value={summary.profitCents == null ? "Unavailable" : formatBdtFromCents(summary.profitCents)}
              accent="#5C7CFA"
            />
            <StatCard label="Units Sold" value={summary.salesQuantity} accent="#D65B4A" />
          </View>
          <Text style={styles.caption}>
            {summary.salesTransactions} customer sale{summary.salesTransactions === 1 ? "" : "s"} ·
            {" "}Revenue excludes general Stock Out and Damage.
          </Text>
          {summary.missingCostSales > 0 ? (
            <Text style={styles.costWarning}>
              Purchase cost is missing for {summary.missingCostSales} historical sale
              {summary.missingCostSales === 1 ? "" : "s"}. Their original cost is
              unknown, so monthly purchase cost and profit cannot be calculated
              accurately.
            </Text>
          ) : null}
          {trend.length > 0 ? (
            <View style={styles.trend}>
              <Text style={styles.trendTitle}>Revenue trend</Text>
              {trend.map((point) => {
                const maximum = Math.max(...trend.map((item) => item.revenueCents), 1);
                return (
                  <View key={point.month} style={styles.trendRow}>
                    <Text style={styles.trendMonth}>{point.month}</Text>
                    <View style={styles.track}>
                      <View
                        style={[
                          styles.bar,
                          { width: `${(point.revenueCents / maximum) * 100}%` },
                        ]}
                      />
                    </View>
                    <Text style={styles.trendValue}>{formatBdtFromCents(point.revenueCents)}</Text>
                  </View>
                );
              })}
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: 24 },
  title: { color: colors.ink, fontSize: 20, fontWeight: "700" },
  controls: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", marginVertical: 10 },
  arrow: { alignItems: "center", backgroundColor: colors.primarySoft, borderRadius: 8, height: 32, justifyContent: "center", width: 32 },
  arrowText: { color: colors.primary, fontSize: 24, lineHeight: 26 },
  disabled: { opacity: 0.35 },
  month: { color: colors.ink, fontSize: 15, fontWeight: "700" },
  grid: { gap: 8 },
  row: { flexDirection: "row" },
  caption: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 4 },
  costWarning: { color: colors.danger, fontSize: 12, lineHeight: 18 },
  empty: { backgroundColor: colors.surface, borderRadius: 14, color: colors.muted, padding: 18, textAlign: "center" },
  trend: { backgroundColor: colors.surface, borderRadius: 14, gap: 9, marginTop: 8, padding: 15 },
  trendTitle: { color: colors.ink, fontSize: 15, fontWeight: "700" },
  trendRow: { alignItems: "center", flexDirection: "row", gap: 7 },
  trendMonth: { color: colors.muted, fontSize: 11, width: 45 },
  track: { backgroundColor: colors.primarySoft, borderRadius: 4, flex: 1, height: 8, overflow: "hidden" },
  bar: { backgroundColor: colors.primary, borderRadius: 4, height: "100%" },
  trendValue: { color: colors.ink, fontSize: 11, textAlign: "right", width: 58 },
});
