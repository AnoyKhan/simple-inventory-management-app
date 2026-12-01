import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";

import {
    InputField,
    PrimaryButton,
    Screen,
    colors,
} from "@/components/InventoryUI";
import { useInventory } from "@/context/InventoryContext";
import { DamageReason } from "@/types/product";
import { backOrReplace } from "@/utils/navigation";

export default function StockOperation({
  mode,
}: {
  mode: "in" | "out" | "damage";
}) {
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    loading,
    error: inventoryError,
    getProduct,
    adjustStock,
    recordDamage,
  } = useInventory();
  const product = getProduct(id);
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const [reason, setReason] = useState<DamageReason>("BROKEN");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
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
    if (submitting) return;
    const value = Number(amount);
    if (
      !Number.isInteger(value) ||
      value <= 0 ||
      ((mode === "out" || mode === "damage") && value > product.quantity)
    ) {
      setError(
        mode === "out" || mode === "damage"
          ? "Enter a valid amount within current stock."
          : "Enter a positive whole number.",
      );
      return;
    }
    if (submitting) return;
    if (mode === "damage") {
      setSubmitting(true);
      Alert.alert(
        "Record damage?",
        `${value} units of ${product.name} will be removed from stock.`,
        [
          { text: "Cancel", style: "cancel", onPress: () => setSubmitting(false) },
          { text: "Confirm", onPress: () => void saveDamage(value) },
        ],
      );
      return;
    }
    await saveStock(value);
  };
  const saveStock = async (value: number) => {
    setSubmitting(true);
    try {
      await adjustStock(product.id, mode === "in" ? value : -value);
      backOrReplace("/products");
    } catch (cause) {
      console.error("Unable to update stock", cause);
      setError("Unable to update stock. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };
  const saveDamage = async (value: number) => {
    setSubmitting(true);
    try {
      await recordDamage(product.id, value, reason, note);
      backOrReplace("/products");
    } catch (cause) {
      console.error("Unable to record damage", cause);
      setError("Unable to record damage. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <Screen>
      <Text style={styles.title}>
        {mode === "in" ? "Stock In" : mode === "out" ? "Stock Out" : "Damage"}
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
      {mode === "damage" ? (
        <>
          <Text style={styles.label}>Reason</Text>
          <View style={styles.reasonRow}>
            {(["BROKEN", "EXPIRED", "OTHER"] as DamageReason[]).map((option) => (
              <Pressable
                key={option}
                onPress={() => setReason(option)}
                style={[styles.reason, reason === option && styles.selectedReason]}
              >
                <Text style={[styles.reasonText, reason === option && styles.selectedReasonText]}>
                  {option.charAt(0) + option.slice(1).toLowerCase()}
                </Text>
              </Pressable>
            ))}
          </View>
          {reason === "OTHER" ? (
            <InputField
              label="Note (optional)"
              value={note}
              onChangeText={setNote}
              placeholder="Add a short note"
              maxLength={120}
            />
          ) : null}
        </>
      ) : null}
      <PrimaryButton
        title={submitting ? "Saving..." : mode === "in" ? "Confirm Stock In" : mode === "out" ? "Confirm Stock Out" : "Record Damage"}
        onPress={submit}
        disabled={submitting}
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
  label: { color: colors.ink, fontSize: 14, fontWeight: "600", marginBottom: 7 },
  reasonRow: { flexDirection: "row", gap: 8, marginBottom: 14 },
  reason: { borderColor: colors.line, borderRadius: 10, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10 },
  selectedReason: { backgroundColor: colors.primary, borderColor: colors.primary },
  reasonText: { color: colors.ink, fontWeight: "600" },
  selectedReasonText: { color: "#FFFFFF" },
});
