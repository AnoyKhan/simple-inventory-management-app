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
        <Text style={styles.empty}>No sales recorded for this month.</Text>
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
            {summary.salesTransactions} sale{summary.salesTransactions === 1 ? "" : "s"} ·
            {" "}Includes Customer Sales and Direct Stock Out; excludes general adjustments and Damage.
          </Text>
          {summary.missingCostSales > 0 ? (
            <Text style={styles.costWarning}>
              Purchase cost is missing for {summary.missingCostSales} historical sale
              {summary.missingCostSales === 1 ? "" : "s"}. Their original cost is
              unknown, so monthly purchase cost and profit cannot be calculated
              accurately.
            </Text>
          ) : null}
          <RevenueTrendChart points={trend} />
        </View>
      ) : null}
    </View>
  );
}

function RevenueTrendChart({ points }: { points: MonthlyRevenuePoint[] }) {
  const maximum = Math.max(...points.map((point) => point.revenueCents), 1);
  const ticks = [maximum, maximum / 2, 0];

  return (
    <View style={styles.trend}>
      <Text style={styles.trendTitle}>Revenue trend</Text>
      {points.length === 0 ? (
        <Text style={styles.chartEmpty}>No revenue trend data available.</Text>
      ) : (
        <>
          <Text style={styles.axisTitle}>Revenue (BDT / ৳)</Text>
          <View style={styles.chartFrame}>
            <View style={styles.yAxis}>
              {ticks.map((tick, index) => (
                <Text key={index} style={styles.axisLabel}>
                  {formatCompactBdt(tick)}
                </Text>
              ))}
            </View>
            <View style={styles.chartMain}>
              <View style={styles.valueLabels}>
                {points.map((point) => (
                  <Text
                    key={point.month}
                    accessibilityLabel={`${point.month} revenue ${formatBdtFromCents(point.revenueCents)}`}
                    adjustsFontSizeToFit
                    numberOfLines={1}
                    style={styles.valueLabel}
                  >
                    {formatCompactBdt(point.revenueCents)}
                  </Text>
                ))}
              </View>
              <View style={styles.plotArea}>
                <View style={[styles.gridLine, styles.topGridLine]} />
                <View style={[styles.gridLine, styles.middleGridLine]} />
                <View style={[styles.gridLine, styles.bottomGridLine]} />
                <View style={styles.columns}>
                  {points.map((point) => (
                    <View
                      key={point.month}
                      accessible
                      accessibilityLabel={`${point.month} revenue ${formatBdtFromCents(point.revenueCents)}`}
                      style={styles.column}
                    >
                      <View
                        style={[
                          styles.verticalBar,
                          {
                            height: `${(point.revenueCents / maximum) * 100}%`,
                          },
                        ]}
                      />
                    </View>
                  ))}
                </View>
              </View>
            </View>
          </View>
          <View style={styles.monthLabels}>
            {points.map((point) => (
              <Text key={point.month} numberOfLines={1} style={styles.monthLabel}>
                {formatMonthLabel(point.month)}
              </Text>
            ))}
          </View>
        </>
      )}
    </View>
  );
}

function formatCompactBdt(amountInCents: number) {
  const amount = amountInCents / 100;
  if (amount >= 1_000_000) return `৳${(amount / 1_000_000).toFixed(1)}M`;
  if (amount >= 1_000) return `৳${(amount / 1_000).toFixed(1)}K`;
  return `৳${amount.toFixed(amount % 1 === 0 ? 0 : 2)}`;
}

function formatMonthLabel(month: string) {
  const monthNumber = Number(month.slice(5, 7));
  return new Date(2000, monthNumber - 1, 1).toLocaleDateString(undefined, {
    month: "short",
  });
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
  row: { flexDirection: "row", gap: 8 },
  caption: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 4 },
  costWarning: { color: colors.danger, fontSize: 12, lineHeight: 18 },
  empty: { backgroundColor: colors.surface, borderRadius: 14, color: colors.muted, padding: 18, textAlign: "center" },
  trend: { backgroundColor: colors.surface, borderRadius: 14, marginTop: 8, padding: 15 },
  trendTitle: { color: colors.ink, fontSize: 15, fontWeight: "700" },
  axisTitle: { color: colors.muted, fontSize: 11, marginTop: 10 },
  chartFrame: { flexDirection: "row", gap: 8, marginTop: 7 },
  yAxis: {
    height: 128,
    justifyContent: "space-between",
    marginTop: 20,
    paddingBottom: 1,
    width: 44,
  },
  axisLabel: { color: colors.muted, fontSize: 9, textAlign: "right" },
  chartMain: { flex: 1, minWidth: 0 },
  valueLabels: { flexDirection: "row", height: 20 },
  valueLabel: {
    color: colors.ink,
    flex: 1,
    fontSize: 9,
    fontWeight: "700",
    minWidth: 0,
    textAlign: "center",
  },
  plotArea: { height: 128, position: "relative" },
  gridLine: { borderTopColor: colors.line, borderTopWidth: StyleSheet.hairlineWidth, left: 0, position: "absolute", right: 0 },
  topGridLine: { top: 0 },
  middleGridLine: { top: "50%" },
  bottomGridLine: { bottom: 0 },
  columns: { alignItems: "flex-end", flexDirection: "row", height: "100%" },
  column: { alignItems: "center", flex: 1, height: "100%", justifyContent: "flex-end", minWidth: 0 },
  verticalBar: {
    backgroundColor: colors.primary,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
    width: "48%",
  },
  monthLabels: { flexDirection: "row", marginLeft: 52, marginTop: 6 },
  monthLabel: { color: colors.muted, flex: 1, fontSize: 10, textAlign: "center" },
  chartEmpty: { color: colors.muted, fontSize: 12, paddingVertical: 18, textAlign: "center" },
});
