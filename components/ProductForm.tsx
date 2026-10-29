import { useState } from "react";
import {
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    View,
} from "react-native";

import { InputField, PrimaryButton, colors } from "@/components/InventoryUI";
import { ProductInput } from "@/types/product";

type Props = {
  initialValues?: ProductInput;
  allowQuantityEdit?: boolean;
  submitLabel: string;
  onSubmit: (input: ProductInput) => void | Promise<void>;
  onCancel: () => void;
};
type FormValues = Record<keyof ProductInput, string>;

export default function ProductForm({
  initialValues,
  allowQuantityEdit = true,
  submitLabel,
  onSubmit,
  onCancel,
}: Props) {
  const [values, setValues] = useState<FormValues>({
    name: initialValues?.name ?? "",
    category: initialValues?.category ?? "",
    price: initialValues?.price.toString() ?? "",
    quantity: initialValues?.quantity.toString() ?? "",
    lowStockThreshold: initialValues?.lowStockThreshold.toString() ?? "",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const update = (key: keyof FormValues, value: string) =>
    setValues((current) => ({ ...current, [key]: value }));
  const submit = async () => {
    if (saving) return;
    const price = Number(values.price);
    const quantity = Number(values.quantity);
    const threshold = Number(values.lowStockThreshold);
    if (
      !values.name.trim() ||
      !values.category.trim() ||
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isInteger(quantity) ||
      quantity < 0 ||
      !Number.isInteger(threshold) ||
      threshold < 0
    ) {
      setError("Enter valid values in every field.");
      return;
    }
    setError("");
    setSaving(true);
    try {
      await onSubmit({
        name: values.name.trim(),
        category: values.category.trim(),
        price,
        quantity,
        lowStockThreshold: threshold,
      });
    } catch (cause) {
      console.error("Unable to save product", cause);
      setError(cause instanceof Error ? cause.message : "Unable to save product.");
    } finally {
      setSaving(false);
    }
  };
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.keyboard}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <InputField
          label="Product Name"
          value={values.name}
          onChangeText={(value) => update("name", value)}
          placeholder="e.g. Wireless Mouse"
        />
        <InputField
          label="Category"
          value={values.category}
          onChangeText={(value) => update("category", value)}
          placeholder="e.g. Accessories"
        />
        <InputField
          label="Price"
          value={values.price}
          onChangeText={(value) => update("price", value)}
          placeholder="0.00"
          keyboardType="decimal-pad"
        />
        {allowQuantityEdit ? (
          <InputField
            label="Quantity"
            value={values.quantity}
            onChangeText={(value) => update("quantity", value)}
            placeholder="0"
            keyboardType="number-pad"
          />
        ) : null}
        <InputField
          label="Low Stock Threshold"
          value={values.lowStockThreshold}
          onChangeText={(value) => update("lowStockThreshold", value)}
          placeholder="5"
          keyboardType="number-pad"
        />
        {error ? (
          <InputField
            label=""
            error={error}
            editable={false}
            style={styles.hiddenInput}
          />
        ) : null}
        <View style={styles.actions}>
          <PrimaryButton
            title={saving ? "Saving..." : submitLabel}
            onPress={submit}
            disabled={saving}
          />
          <PrimaryButton title="Cancel" onPress={onCancel} secondary />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
const styles = StyleSheet.create({
  keyboard: { flex: 1 },
  content: { paddingBottom: 30, paddingTop: 18 },
  actions: { gap: 10, marginTop: 8 },
  hiddenInput: {
    backgroundColor: colors.background,
    borderWidth: 0,
    height: 18,
    padding: 0,
  },
});
