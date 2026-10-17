import { DimensionValue, StyleSheet, Text, View } from "react-native";

import { colors } from "@/components/InventoryUI";
import { CategorySummary as CategorySummaryData } from "@/utils/inventoryAnalytics";

export default function CategorySummary({
  category,
  maximumUnits,
}: {
  category: CategorySummaryData;
  maximumUnits: number;
}) {
  const fillWidth: DimensionValue =
    maximumUnits > 0
      ? `${Math.max((category.totalUnits / maximumUnits) * 100, 4)}%`
      : "0%";

  return (
    <View style={styles.row}>
      <View style={styles.details}>
        <Text style={styles.name}>{category.name}</Text>
        <Text style={styles.meta}>
          {category.productCount}{" "}
          {category.productCount === 1 ? "product" : "products"}
          {"  "}
          {category.totalUnits} units
        </Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: fillWidth }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    marginBottom: 8,
    padding: 13,
  },
  details: { marginBottom: 10 },
  name: { color: colors.ink, fontSize: 15, fontWeight: "700" },
  meta: { color: colors.muted, fontSize: 13, marginTop: 4 },
  track: {
    backgroundColor: colors.primarySoft,
    borderRadius: 4,
    height: 7,
    overflow: "hidden",
  },
  fill: { backgroundColor: colors.primary, borderRadius: 4, height: 7 },
});
