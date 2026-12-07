import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text } from "react-native";

import {
  FormError,
  InputField,
  PrimaryButton,
  Screen,
  colors,
} from "@/components/InventoryUI";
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
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
      >
        <Text style={styles.title}>Record Payment</Text>
        <Text style={styles.due}>
          Remaining due: {dueCents == null ? "Loading..." : formatBdtFromCents(dueCents)}
        </Text>
        <InputField label="Payment Amount (BDT)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" />
        <FormError message={error} />
        <PrimaryButton title={saving ? "Saving..." : "Save Payment"} onPress={submit} disabled={saving || dueCents == null} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { flexGrow: 1, paddingBottom: 24 },
  title: { color: colors.ink, fontSize: 28, fontWeight: "800", paddingTop: 24 },
  due: { color: colors.warning, fontSize: 16, fontWeight: "700", marginBottom: 20, marginTop: 10 },
});
