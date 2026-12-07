import { useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import {
    InputField,
    PrimaryButton,
    Screen,
    colors,
} from "@/components/InventoryUI";
import { useInventory } from "@/context/InventoryContext";
import { DamageReason } from "@/types/product";
import { formatBdt, formatBdtFromCents } from "@/utils/currency";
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
    getProductPurchaseCostCents,
    adjustStock,
    recordStockOut,
    recordDamage,
  } = useInventory();
  const product = getProduct(id);
  const [amount, setAmount] = useState("");
  const [unitPrice, setUnitPrice] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [reason, setReason] = useState<DamageReason>("BROKEN");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const submissionLock = useRef(false);
  const stockOutPriceInputRef = useRef<TextInput | null>(null);
  const quantityInputRef = useRef<TextInput | null>(null);
  const noteInputRef = useRef<TextInput | null>(null);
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
  const stockOutPrice = unitPrice ?? product.price.toFixed(2);
  const submit = async () => {
    if (submissionLock.current) return;
    const value = Number(amount);
    if (
      !Number.isSafeInteger(value) ||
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
    if (mode === "damage") {
      submissionLock.current = true;
      setSubmitting(true);
      Alert.alert(
        "Record damage?",
        `${value} units of ${product.name} will be removed from stock.`,
        [
          {
            text: "Cancel",
            style: "cancel",
            onPress: () => {
              submissionLock.current = false;
              setSubmitting(false);
            },
          },
          { text: "Confirm", onPress: () => void saveDamage(value) },
        ],
      );
      return;
    }
    if (mode === "out") {
      const normalizedPrice = stockOutPrice.trim();
      if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(normalizedPrice)) {
        setError("Enter a valid non-negative stock-out price.");
        return;
      }
      const parsedPrice = Number(normalizedPrice);
      const unitPriceCents = Math.round(parsedPrice * 100);
      if (
        !Number.isFinite(parsedPrice) ||
        parsedPrice < 0 ||
        !Number.isSafeInteger(unitPriceCents) ||
        !Number.isSafeInteger(value * unitPriceCents)
      ) {
        setError("Enter a valid non-negative stock-out price.");
        return;
      }

      submissionLock.current = true;
      setSubmitting(true);
      void confirmDirectStockOut(value, unitPriceCents);
      return;
    }
    await saveStock(value);
  };
  const releaseSubmission = () => {
    submissionLock.current = false;
    setSubmitting(false);
  };
  const confirmDirectStockOut = async (
    value: number,
    unitPriceCents: number,
  ) => {
    try {
      const purchaseCostCents = await getProductPurchaseCostCents(product.id);
      if (purchaseCostCents === null) {
        const message =
          "Update this product's purchase cost before recording Direct Stock Out.";
        setError(message);
        Alert.alert("Purchase cost required", message, [
          { text: "OK", onPress: releaseSubmission },
        ]);
        return;
      }
      if (
        !Number.isSafeInteger(purchaseCostCents) ||
        purchaseCostCents < 0
      ) {
        throw new Error("The product's purchase cost is invalid.");
      }

      const lossPerUnitCents = purchaseCostCents - unitPriceCents;
      const totalLossCents = lossPerUnitCents * value;
      if (lossPerUnitCents > 0 && !Number.isSafeInteger(totalLossCents)) {
        throw new Error("The expected loss is too large to calculate.");
      }

      if (lossPerUnitCents > 0) {
        Alert.alert(
          "Confirm loss-making sale?",
          `${value} units of ${product.name}\n\n` +
            `Purchase cost per unit: ${formatBdtFromCents(purchaseCostCents)}\n` +
            `Selling price per unit: ${formatBdtFromCents(unitPriceCents)}\n` +
            `Expected loss per unit: ${formatBdtFromCents(lossPerUnitCents)}\n` +
            `Total expected loss: ${formatBdtFromCents(totalLossCents)}`,
          [
            {
              text: "Cancel",
              style: "cancel",
              onPress: releaseSubmission,
            },
            {
              text: "Confirm sale at a loss",
              style: "destructive",
              onPress: () =>
                void saveStock(
                  value,
                  unitPriceCents,
                  purchaseCostCents,
                  true,
                ),
            },
          ],
        );
        return;
      }

      Alert.alert(
        "Confirm Stock Out",
        `${value} units of ${product.name} at ${formatBdtFromCents(unitPriceCents)} each. Total: ${formatBdtFromCents(value * unitPriceCents)}.`,
        [
          {
            text: "Cancel",
            style: "cancel",
            onPress: releaseSubmission,
          },
          {
            text: "Confirm",
            onPress: () =>
              void saveStock(
                value,
                unitPriceCents,
                purchaseCostCents,
                false,
              ),
          },
        ],
      );
    } catch (cause) {
      console.error("Unable to validate stock-out purchase cost", cause);
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to verify the product's purchase cost.",
      );
      releaseSubmission();
    }
  };
  const saveStock = async (
    value: number,
    unitPriceCents?: number,
    expectedPurchaseCostCents?: number,
    confirmLoss = false,
  ) => {
    if (submissionLock.current && mode === "in") return;
    submissionLock.current = true;
    setSubmitting(true);
    try {
      if (mode === "out") {
        if (
          unitPriceCents == null ||
          expectedPurchaseCostCents == null
        ) {
          throw new Error(
            "Selling price and verified purchase cost are required.",
          );
        }
        await recordStockOut(
          product.id,
          value,
          unitPriceCents,
          expectedPurchaseCostCents,
          confirmLoss,
        );
        Alert.alert(
          "Stock Out Complete",
          `${value} units of ${product.name} were removed. Remaining stock: ${product.quantity - value} units.`,
          [{ text: "OK", onPress: () => backOrReplace("/products") }],
        );
      } else {
        await adjustStock(product.id, value);
        backOrReplace("/products");
      }
    } catch (cause) {
      console.error("Unable to update stock", cause);
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to update stock. Please try again.",
      );
      submissionLock.current = false;
    } finally {
      setSubmitting(false);
    }
  };
  const saveDamage = async (value: number) => {
    if (!submissionLock.current) return;
    setSubmitting(true);
    try {
      await recordDamage(product.id, value, reason, note);
      backOrReplace("/products");
    } catch (cause) {
      console.error("Unable to record damage", cause);
      setError("Unable to record damage. Please try again.");
      submissionLock.current = false;
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <Screen>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
      >
      <Text style={styles.title}>
        {mode === "in" ? "Stock In" : mode === "out" ? "Stock Out" : "Damage"}
      </Text>
      <Text style={styles.product}>{product.name}</Text>
      {mode === "out" ? (
        <>
          <Text style={styles.purchaseCost}>
            Purchase cost per unit:{" "}
            <Text style={styles.bold}>
              {product.purchaseCost == null
                ? "Not Available"
                : formatBdt(product.purchaseCost)}
            </Text>
          </Text>
          <Text style={styles.current}>
            Current quantity:{" "}
            <Text style={styles.bold}>{product.quantity} units</Text>
          </Text>
          <Text style={styles.current}>
            Selling price per unit:{" "}
            <Text style={styles.bold}>{formatBdtFromCents(Math.round(product.price * 100))}</Text>
          </Text>
          <InputField
            label="Stock-out Price per Unit (BDT)"
            value={stockOutPrice}
            onChangeText={setUnitPrice}
            keyboardType="decimal-pad"
            placeholder="0.00"
            editable={!submitting}
            inputRef={stockOutPriceInputRef}
            nextInputRef={quantityInputRef}
          />
          <Text style={styles.total}>
            Total:{" "}
            {formatBdtFromCents(
              (Number.isSafeInteger(Number(amount)) ? Number(amount) : 0) *
                (Number.isFinite(Number(stockOutPrice))
                  ? Math.max(0, Math.round(Number(stockOutPrice) * 100))
                  : 0),
            )}
          </Text>
        </>
      ) : (
        <Text style={styles.current}>
          Current quantity:{" "}
          <Text style={styles.bold}>{product.quantity} units</Text>
        </Text>
      )}
      <InputField
        label={mode === "in" ? "Quantity to add" : "Quantity to remove"}
        value={amount}
        onChangeText={setAmount}
        keyboardType="number-pad"
        placeholder="0"
        error={error}
        editable={!submitting}
        inputRef={quantityInputRef}
        nextInputRef={
          mode === "damage" && reason === "OTHER"
            ? noteInputRef
            : undefined
        }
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
              inputRef={noteInputRef}
            />
          ) : null}
        </>
      ) : null}
      <PrimaryButton
        title={submitting ? "Saving..." : mode === "in" ? "Confirm Stock In" : mode === "out" ? "Confirm Stock Out" : "Record Damage"}
        onPress={submit}
        disabled={submitting}
      />
      </ScrollView>
    </Screen>
  );
}
const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { flexGrow: 1, paddingBottom: 24 },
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
  purchaseCost: {
    color: colors.muted,
    fontSize: 15,
    marginBottom: 8,
  },
  total: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 16,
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
