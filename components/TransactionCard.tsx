import { StyleSheet, Text, View } from "react-native";

import { colors } from "@/components/InventoryUI";
import { StockTransaction } from "@/types/product";
import { formatBdtFromCents } from "@/utils/currency";

export default function TransactionCard({
  transaction,
}: {
  transaction: StockTransaction;
}) {
  const isStockIn = transaction.type === "IN";
  const isDamage = transaction.type === "DAMAGE";
  const isCustomerSale = transaction.type === "OUT" && transaction.source === "SALE";
  const isDirectSale =
    transaction.type === "OUT" && transaction.source === "DIRECT_STOCK_OUT";
  const isSale = isCustomerSale || isDirectSale;
  const sign = isStockIn ? "+" : "-";

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.info}>
          <Text style={styles.productName}>{transaction.productName}</Text>
          <Text
            style={[
              styles.type,
              { color: isStockIn ? colors.primary : isDamage ? colors.warning : colors.danger },
            ]}
          >
            {isStockIn
              ? "Stock In"
              : isDamage
                ? "Damage"
                : isCustomerSale
                  ? "Customer Sale"
                  : isDirectSale
                    ? "Direct Sale"
                    : "Stock Out"}
          </Text>
        </View>
        <Text
          style={[
            styles.quantity,
            { color: isStockIn ? colors.primary : isDamage ? colors.warning : colors.danger },
          ]}
        >
          {sign}
          {transaction.quantity} units
        </Text>
      </View>
      <View style={styles.footer}>
        <Text style={styles.stockChange}>
          {transaction.previousQuantity} → {transaction.newQuantity}
        </Text>
        <Text style={styles.date}>{formatDate(transaction.createdAt)}</Text>
      </View>
      {isSale &&
      transaction.unitSellingPriceCents != null &&
      transaction.totalValueCents != null ? (
        <Text style={styles.saleAmount}>
          {formatBdtFromCents(transaction.unitSellingPriceCents)} per unit ·{" "}
          {formatBdtFromCents(transaction.totalValueCents)} total
        </Text>
      ) : null}
      {isDamage && transaction.damageReason ? (
        <Text style={styles.damageDetails}>
          {formatDamageReason(transaction.damageReason)}
          {transaction.damageNote ? `: ${transaction.damageNote}` : ""}
        </Text>
      ) : null}
    </View>
  );
}

function formatDamageReason(reason: string) {
  return reason.charAt(0) + reason.slice(1).toLowerCase();
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    marginBottom: 10,
    padding: 15,
  },
  header: {
    alignItems: "flex-start",
    flexDirection: "row",
  },
  info: { flex: 1 },
  productName: {
    color: colors.ink,
    flexShrink: 1,
    fontSize: 16,
    fontWeight: "700",
  },
  type: { fontSize: 13, fontWeight: "700", marginTop: 4 },
  quantity: {
    flexShrink: 0,
    fontSize: 15,
    fontWeight: "800",
    marginLeft: 10,
    textAlign: "right",
  },
  footer: {
    borderTopColor: colors.line,
    borderTopWidth: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    justifyContent: "space-between",
    marginTop: 13,
    paddingTop: 11,
  },
  stockChange: { color: colors.ink, fontSize: 14, fontWeight: "700" },
  date: { color: colors.muted, flexShrink: 1, fontSize: 12, textAlign: "right" },
  damageDetails: {
    color: colors.warning,
    flexShrink: 1,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 9,
  },
  saleAmount: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: "600",
    marginTop: 9,
  },
});
