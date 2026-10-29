import { router, useLocalSearchParams } from "expo-router";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";

import {
  PrimaryButton,
  Screen,
  SectionTitle,
  StockBadge,
  colors,
} from "@/components/InventoryUI";
import TransactionCard from "@/components/TransactionCard";
import { useInventory } from "@/context/InventoryContext";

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
  const recentTransactions = getTransactionsForProduct(product.id).slice(0, 5);
  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <View style={styles.icon}>
            <Text style={styles.iconText}>{product.name.charAt(0)}</Text>
          </View>
          <Text style={styles.name}>{product.name}</Text>
          <Text style={styles.category}>{product.category}</Text>
          <StockBadge status={status} />
        </View>
        <View style={styles.details}>
          <Detail label="Price" value={`$${product.price.toFixed(2)}`} />
          <Detail
            label="Current quantity"
            value={`${product.quantity} units`}
          />
          <Detail
            label="Low stock threshold"
            value={`${product.lowStockThreshold} units`}
          />
        </View>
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
        {recentTransactions.length > 0 ? (
          recentTransactions.map((transaction) => (
            <TransactionCard key={transaction.id} transaction={transaction} />
          ))
        ) : (
          <Text style={styles.noTransactions}>No transactions yet.</Text>
        )}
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
                      router.back();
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
  content: { paddingBottom: 30, paddingTop: 22 },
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
  missing: { color: colors.ink, fontSize: 18, paddingTop: 30 },
});
