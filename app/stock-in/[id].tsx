import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text } from "react-native";

import {
    InputField,
    PrimaryButton,
    Screen,
    colors,
} from "@/components/InventoryUI";
import { useInventory } from "@/context/InventoryContext";

export default function StockInScreen() {
  return <StockOperation mode="in" />;
}
export function StockOperation({ mode }: { mode: "in" | "out" }) {
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    loading,
    error: inventoryError,
    getProduct,
    adjustStock,
  } = useInventory();
  const product = getProduct(id);
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  if (loading)
    return (
      <Screen>
        <Text style={styles.missing}>Loading inventory...</Text>
      </Screen>
    );
  if (inventoryError)
    return (
      <Screen>
        <Text style={styles.missing}>{inventoryError}</Text>
      </Screen>
    );
  if (!product)
    return (
      <Screen>
        <Text style={styles.missing}>Product not found.</Text>
      </Screen>
    );
  const submit = async () => {
    const value = Number(amount);
    if (
      !Number.isInteger(value) ||
      value <= 0 ||
      (mode === "out" && value > product.quantity)
    ) {
      setError(
        mode === "out"
          ? "Enter a valid amount within current stock."
          : "Enter a positive whole number.",
      );
      return;
    }
    try {
      await adjustStock(product.id, mode === "in" ? value : -value);
      router.back();
    } catch (cause) {
      console.error("Unable to update stock", cause);
      setError("Unable to update stock. Please try again.");
    }
  };
  return (
    <Screen>
      <Text style={styles.title}>
        {mode === "in" ? "Stock In" : "Stock Out"}
      </Text>
      <Text style={styles.product}>{product.name}</Text>
      <Text style={styles.current}>
        Current quantity:{" "}
        <Text style={styles.bold}>{product.quantity} units</Text>
      </Text>
      <InputField
        label={mode === "in" ? "Quantity to add" : "Quantity to remove"}
        value={amount}
        onChangeText={setAmount}
        keyboardType="number-pad"
        placeholder="0"
        error={error}
      />
      <PrimaryButton
        title={mode === "in" ? "Confirm Stock In" : "Confirm Stock Out"}
        onPress={submit}
      />
    </Screen>
  );
}
const styles = StyleSheet.create({
  title: { color: colors.ink, fontSize: 28, fontWeight: "800", paddingTop: 24 },
  product: {
    color: colors.primary,
    fontSize: 18,
    fontWeight: "700",
    marginTop: 10,
  },
  current: {
    color: colors.muted,
    fontSize: 15,
    marginBottom: 28,
    marginTop: 8,
  },
  bold: { color: colors.ink, fontWeight: "700" },
  missing: { color: colors.ink, fontSize: 18, paddingTop: 30 },
});
