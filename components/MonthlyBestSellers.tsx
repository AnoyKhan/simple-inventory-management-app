import { useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

import { colors } from "@/components/InventoryUI";
import { useInventory } from "@/context/InventoryContext";
import { MonthlyBestSeller } from "@/database/productRepository";

const DONUT_COLORS = [
  colors.primary,
  "#D98B37",
  "#5C7CFA",
  "#D65B4A",
  "#7D6E9F",
];
const DONUT_CENTER = 100;
const DONUT_OUTER_RADIUS = 88;
const DONUT_INNER_RADIUS = 58;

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
  const [selectedProductName, setSelectedProductName] = useState<string | null>(
    null,
  );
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

  const totalUnits = sales.reduce((total, item) => total + item.quantity, 0);
  const segments = useMemo(() => {
    return sales.map((item, index) => {
      const unitsBefore = sales
        .slice(0, index)
        .reduce((total, previous) => total + previous.quantity, 0);
      const startAngle =
        -Math.PI / 2 + (unitsBefore / totalUnits) * Math.PI * 2;
      const endAngle =
        -Math.PI / 2 +
        ((unitsBefore + item.quantity) / totalUnits) * Math.PI * 2;
      const segment = {
        ...item,
        color: DONUT_COLORS[index % DONUT_COLORS.length],
        path:
          sales.length === 1
            ? null
            : createDonutSegmentPath(
                startAngle,
                endAngle,
                DONUT_OUTER_RADIUS,
                DONUT_INNER_RADIUS,
              ),
      };
      return segment;
    });
  }, [sales, totalUnits]);
  const selectedProduct = sales.find(
    (item) => item.productName === selectedProductName,
  );
  const canGoForward = selectedMonth < currentMonth;
  const changeMonth = (offset: number) => {
    setSelectedProductName(null);
    setSelectedMonth(
      (value) => new Date(value.getFullYear(), value.getMonth() + offset, 1),
    );
  };

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text style={styles.title}>Monthly Best-Selling Products</Text>
        <View style={styles.monthControls}>
          <Pressable
            accessibilityLabel="Previous month"
            onPress={() => changeMonth(-1)}
            style={styles.arrow}
          >
            <Text style={styles.arrowText}>‹</Text>
          </Pressable>
          <Text style={styles.month}>{monthLabel(selectedMonth)}</Text>
          <Pressable
            accessibilityLabel="Next month"
            disabled={!canGoForward}
            onPress={() => changeMonth(1)}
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
        {!loading && !error && sales.length > 0 ? (
          <>
            <View style={styles.donutContainer}>
              <Svg
                accessibilityLabel="Monthly best-selling products donut chart"
                height={210}
                viewBox="0 0 200 200"
                width="100%"
              >
                {segments.length === 1 ? (
                  <Circle
                    accessibilityLabel={`${segments[0].productName}: ${segments[0].quantity} units sold`}
                    cx={DONUT_CENTER}
                    cy={DONUT_CENTER}
                    fill={segments[0].color}
                    onPress={() =>
                      setSelectedProductName(segments[0].productName)
                    }
                    r={DONUT_OUTER_RADIUS}
                  />
                ) : (
                  segments.map((segment) => (
                    <Path
                      key={segment.productName}
                      accessibilityLabel={`${segment.productName}: ${segment.quantity} units sold`}
                      d={segment.path ?? ""}
                      fill={segment.color}
                      onPress={() =>
                        setSelectedProductName((current) =>
                          current === segment.productName
                            ? null
                            : segment.productName,
                        )
                      }
                      opacity={
                        selectedProductName &&
                        selectedProductName !== segment.productName
                          ? 0.55
                          : 1
                      }
                      stroke={
                        selectedProductName === segment.productName
                          ? colors.ink
                          : colors.surface
                      }
                      strokeWidth={
                        selectedProductName === segment.productName ? 4 : 2
                      }
                    />
                  ))
                )}
                <Circle
                  cx={DONUT_CENTER}
                  cy={DONUT_CENTER}
                  fill={colors.surface}
                  r={DONUT_INNER_RADIUS}
                />
              </Svg>
              <View pointerEvents="none" style={styles.donutCenter}>
                <Text style={styles.totalUnitsLabel}>TOTAL UNITS</Text>
                <Text adjustsFontSizeToFit numberOfLines={1} style={styles.totalUnits}>
                  {totalUnits}
                </Text>
                <Text style={styles.unitsLabel}>sold</Text>
              </View>
            </View>
            <Text style={styles.selectionHint}>
              {selectedProduct
                ? `${selectedProduct.productName} · ${selectedProduct.quantity} units sold`
                : "Tap a segment or product to highlight"}
            </Text>
            <View style={styles.legend}>
              {segments.map((segment) => {
                const isSelected =
                  selectedProductName === segment.productName;
                return (
                  <Pressable
                    key={segment.productName}
                    accessibilityRole="button"
                    accessibilityLabel={`${segment.productName}, ${segment.quantity} units sold`}
                    onPress={() =>
                      setSelectedProductName((current) =>
                        current === segment.productName
                          ? null
                          : segment.productName,
                      )
                    }
                    style={[
                      styles.legendRow,
                      isSelected && styles.selectedLegendRow,
                    ]}
                  >
                    <View
                      style={[
                        styles.legendSwatch,
                        { backgroundColor: segment.color },
                      ]}
                    />
                    <Text
                      numberOfLines={1}
                      style={styles.legendProduct}
                    >
                      {segment.productName}
                    </Text>
                    <Text style={styles.legendQuantity}>
                      {segment.quantity} sold
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : null}
      </View>
    </View>
  );
}

function createDonutSegmentPath(
  startAngle: number,
  endAngle: number,
  outerRadius: number,
  innerRadius: number,
) {
  const outerStart = pointOnCircle(outerRadius, startAngle);
  const outerEnd = pointOnCircle(outerRadius, endAngle);
  const innerEnd = pointOnCircle(innerRadius, endAngle);
  const innerStart = pointOnCircle(innerRadius, startAngle);
  const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;

  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerEnd.x} ${innerEnd.y}`,
    `A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${innerStart.x} ${innerStart.y}`,
    "Z",
  ].join(" ");
}

function pointOnCircle(radius: number, angle: number) {
  return {
    x: DONUT_CENTER + radius * Math.cos(angle),
    y: DONUT_CENTER + radius * Math.sin(angle),
  };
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
  donutContainer: {
    alignItems: "center",
    height: 210,
    justifyContent: "center",
    position: "relative",
  },
  donutCenter: {
    alignItems: "center",
    bottom: 0,
    justifyContent: "center",
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
  totalUnitsLabel: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.7,
  },
  totalUnits: { color: colors.ink, fontSize: 26, fontWeight: "800", maxWidth: 100 },
  unitsLabel: { color: colors.muted, fontSize: 11 },
  selectionHint: {
    color: colors.muted,
    fontSize: 12,
    marginBottom: 8,
    marginTop: 4,
    textAlign: "center",
  },
  legend: { gap: 4 },
  legendRow: {
    alignItems: "center",
    borderRadius: 8,
    flexDirection: "row",
    gap: 9,
    minHeight: 38,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  selectedLegendRow: { backgroundColor: colors.primarySoft },
  legendSwatch: { borderRadius: 5, height: 10, width: 10 },
  legendProduct: { color: colors.ink, flex: 1, fontSize: 13, fontWeight: "600", minWidth: 0 },
  legendQuantity: { color: colors.muted, flexShrink: 0, fontSize: 12, fontWeight: "700" },
  empty: { color: colors.muted, paddingVertical: 18, textAlign: "center" },
});
