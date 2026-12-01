import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, Text } from "react-native";

import { InputField, PrimaryButton, Screen, colors } from "@/components/InventoryUI";
import { useInventory } from "@/context/InventoryContext";
import { formatBdtFromCents } from "@/utils/currency";

export default function CustomerPaymentScreen() {
  const { id, purchaseId } = useLocalSearchParams<{ id: string; purchaseId: string }>();
  const { getCustomerPurchases, recordCustomerPayment } = useInventory();
  const [dueCents, setDueCents] = useState<number | null>(null);
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (id) void getCustomerPurchases(id).then((items) => {
      const purchase = items.find((item) => item.id === purchaseId);
      setDueCents(purchase?.dueAmountCents ?? null);
    }).catch(() => setError("Unable to load purchase."));
  }, [getCustomerPurchases, id, purchaseId]);
  const submit = async () => {
    if (saving || dueCents == null) return;
    const amountCents = Math.round(Number(amount) * 100);
    if (!Number.isSafeInteger(amountCents) || amountCents <= 0 || amountCents > dueCents) {
      setError("Payment must be positive and no greater than the remaining due.");
      return;
    }
    setSaving(true);
    try {
      await recordCustomerPayment(id, purchaseId, amountCents);
      router.replace({
        pathname: "/(tabs)/(customers)/customer/[id]",
        params: { id },
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to record payment.");
    } finally {
      setSaving(false);
    }
  };
  return (
    <Screen>
      <Text style={styles.title}>Record Payment</Text>
      <Text style={styles.due}>
        Remaining due: {dueCents == null ? "Loading..." : formatBdtFromCents(dueCents)}
      </Text>
      <InputField label="Payment Amount (BDT)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" />
      <InputField label="" error={error} editable={false} />
      <PrimaryButton title={saving ? "Saving..." : "Save Payment"} onPress={submit} disabled={saving || dueCents == null} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.ink, fontSize: 28, fontWeight: "800", paddingTop: 24 },
  due: { color: colors.warning, fontSize: 16, fontWeight: "700", marginBottom: 20, marginTop: 10 },
});
