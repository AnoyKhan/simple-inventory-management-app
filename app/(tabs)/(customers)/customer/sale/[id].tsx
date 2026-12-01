import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, Text } from "react-native";

import { InputField, PrimaryButton, Screen, colors } from "@/components/InventoryUI";
import { useInventory } from "@/context/InventoryContext";
import { formatBdt } from "@/utils/currency";

export default function CustomerSaleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { customers, products, createCustomerSale } = useInventory();
  const customer = customers.find((item) => item.id === id);
  const [productId, setProductId] = useState(products[0]?.id ?? "");
  const [quantity, setQuantity] = useState("1");
  const [price, setPrice] = useState(products[0]?.price.toFixed(2) ?? "");
  const [paid, setPaid] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const product = products.find((item) => item.id === productId);
  if (!customer) return <Screen><Text style={styles.status}>Customer not found.</Text></Screen>;
  if (!product) return <Screen><Text style={styles.status}>Add a product before recording a sale.</Text></Screen>;
  const submit = async () => {
    if (saving) return;
    if (product.purchaseCost == null) {
      setError(
        "Enter this product's actual purchase cost before recording a sale.",
      );
      return;
    }
    const parsedQuantity = Number(quantity);
    const unitPriceCents = Math.round(Number(price) * 100);
    const paidAmountCents = Math.round(Number(paid || 0) * 100);
    if (!Number.isSafeInteger(parsedQuantity) || parsedQuantity <= 0 ||
      !Number.isSafeInteger(unitPriceCents) || unitPriceCents < 0 ||
      !Number.isSafeInteger(paidAmountCents) || paidAmountCents < 0) {
      setError("Enter valid quantity, price, and payment values.");
      return;
    }
    setSaving(true);
    try {
      await createCustomerSale({
        customerId: customer.id,
        productId: product.id,
        quantity: parsedQuantity,
        unitSellingPriceCents: unitPriceCents,
        paidAmountCents,
      });
      router.replace({
        pathname: "/(tabs)/(customers)/customer/[id]",
        params: { id: customer.id },
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to record sale.");
    } finally {
      setSaving(false);
    }
  };
  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Customer Sale</Text>
        <Text style={styles.subtitle}>{customer.fullName}</Text>
        <Text style={styles.purchaseCost}>
          Purchase cost:{" "}
          {product.purchaseCost == null
            ? "Unavailable"
            : formatBdt(product.purchaseCost)}
        </Text>
        {product.purchaseCost == null ? (
          <Text style={styles.costWarning}>
            Set an accurate purchase cost for this product before recording a sale.
          </Text>
        ) : null}
        <Text style={styles.label}>Product</Text>
        {products.map((item) => (
          <PrimaryButton
            key={item.id}
            title={`${item.name} · ${item.quantity} in stock`}
            onPress={() => {
              setProductId(item.id);
              setPrice(item.price.toFixed(2));
            }}
            secondary={item.id !== productId}
          />
        ))}
        <InputField label="Quantity" value={quantity} onChangeText={setQuantity} keyboardType="number-pad" />
        <InputField label="Unit Selling Price (BDT)" value={price} onChangeText={setPrice} keyboardType="decimal-pad" />
        <InputField label="Paid Amount (BDT, optional)" value={paid} onChangeText={setPaid} keyboardType="decimal-pad" />
        <InputField label="" error={error} editable={false} />
        <PrimaryButton
          title={saving ? "Saving..." : "Record Sale"}
          onPress={submit}
          disabled={saving || product.purchaseCost == null}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 10, paddingBottom: 30, paddingTop: 22 },
  title: { color: colors.ink, fontSize: 28, fontWeight: "800" },
  subtitle: { color: colors.muted, fontSize: 16, marginBottom: 8 },
  purchaseCost: { color: colors.ink, fontSize: 14, fontWeight: "600" },
  costWarning: { color: colors.danger, fontSize: 13, lineHeight: 18 },
  label: { color: colors.ink, fontSize: 14, fontWeight: "700" },
  status: { color: colors.muted, paddingTop: 30 },
});
