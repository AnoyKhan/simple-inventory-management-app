import { useRef, useState } from "react";
import {
    KeyboardAvoidingView,
    Keyboard,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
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
const categories = ["Electronics", "Grocery", "Clothing", "Others"];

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
    purchaseCost: initialValues?.purchaseCost?.toString() ?? "",
    quantity: initialValues?.quantity.toString() ?? "",
    lowStockThreshold: initialValues?.lowStockThreshold.toString() ?? "",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const priceInputRef = useRef<TextInput | null>(null);
  const purchaseCostInputRef = useRef<TextInput | null>(null);
  const quantityInputRef = useRef<TextInput | null>(null);
  const thresholdInputRef = useRef<TextInput | null>(null);
  const update = (key: keyof FormValues, value: string) =>
    setValues((current) => ({ ...current, [key]: value }));
  const openCategorySelector = () => {
    Keyboard.dismiss();
    setCategoryOpen(true);
  };
  const submit = async () => {
    if (saving) return;
    const price = Number(values.price);
    const purchaseCost =
      values.purchaseCost.trim() === "" ? null : Number(values.purchaseCost);
    const quantity = Number(values.quantity);
    const threshold = Number(values.lowStockThreshold);
    if (
      !values.name.trim() ||
      !values.category.trim() ||
      !Number.isFinite(price) ||
      price < 0 ||
      (purchaseCost !== null &&
        (!Number.isFinite(purchaseCost) || purchaseCost < 0)) ||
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
        purchaseCost,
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
      behavior={Platform.OS === "android" ? "height" : undefined}
      style={styles.keyboard}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator
      >
        <InputField
          label="Product Name"
          value={values.name}
          onChangeText={(value) => update("name", value)}
          placeholder="e.g. Wireless Mouse"
          returnKeyType="next"
          onSubmitEditing={openCategorySelector}
        />
        <Text style={styles.label}>Category</Text>
        <Pressable
          accessibilityRole="button"
          onPress={openCategorySelector}
          style={styles.select}
        >
          <Text style={values.category ? styles.selectText : styles.placeholder}>
            {values.category || "Select a category"}
          </Text>
        </Pressable>
        <Text style={styles.fieldError}>
          {!values.category.trim() ? "Category is required." : " "}
        </Text>
        <InputField
          label="Price (BDT)"
          value={values.price}
          onChangeText={(value) => update("price", value)}
          placeholder="0.00"
          keyboardType="decimal-pad"
          inputRef={priceInputRef}
          nextInputRef={purchaseCostInputRef}
        />
        <InputField
          label="Purchase Cost (BDT, optional)"
          value={values.purchaseCost}
          onChangeText={(value) => update("purchaseCost", value)}
          placeholder="0.00"
          keyboardType="decimal-pad"
          inputRef={purchaseCostInputRef}
          nextInputRef={
            allowQuantityEdit ? quantityInputRef : thresholdInputRef
          }
        />
        {allowQuantityEdit ? (
          <InputField
            label="Quantity"
            value={values.quantity}
            onChangeText={(value) => update("quantity", value)}
            placeholder="0"
            keyboardType="number-pad"
            inputRef={quantityInputRef}
            nextInputRef={thresholdInputRef}
          />
        ) : null}
        <InputField
          label="Low Stock Threshold"
          value={values.lowStockThreshold}
          onChangeText={(value) => update("lowStockThreshold", value)}
          placeholder="5"
          keyboardType="number-pad"
          inputRef={thresholdInputRef}
        />
        {error ? (
          <Text style={styles.formError}>{error}</Text>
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
      <Modal
        visible={categoryOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCategoryOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close category selector"
            style={StyleSheet.absoluteFill}
            onPress={() => setCategoryOpen(false)}
          />
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Select category</Text>
            <ScrollView
              bounces={false}
              showsVerticalScrollIndicator
              style={styles.categoryModalScroll}
              keyboardShouldPersistTaps="handled"
            >
              {[
                ...categories,
                ...(values.category && !categories.includes(values.category)
                  ? [values.category]
                  : []),
              ].map((category) => (
                <Pressable
                  key={category}
                  onPress={() => {
                    update("category", category);
                    setCategoryOpen(false);
                  }}
                  style={styles.option}
                >
                  <Text style={styles.optionText}>{category}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}
const styles = StyleSheet.create({
  keyboard: { flex: 1 },
  scroll: { flex: 1 },
  content: {
    flexGrow: 1,
    paddingBottom: 36,
    paddingTop: 14,
  },
  actions: { gap: 10, marginTop: 8 },
  formError: {
    backgroundColor: colors.dangerSoft,
    borderRadius: 10,
    color: colors.danger,
    flexShrink: 1,
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  label: { color: colors.ink, fontSize: 14, fontWeight: "600", marginBottom: 7 },
  select: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 11,
    borderWidth: 1,
    flexDirection: "row",
    height: 50,
    paddingHorizontal: 14,
  },
  selectText: { color: colors.ink, fontSize: 16 },
  placeholder: { color: colors.muted, fontSize: 16 },
  fieldError: { color: colors.danger, fontSize: 12, height: 18, marginTop: 3 },
  modalBackdrop: {
    backgroundColor: "rgba(0,0,0,0.35)",
    flex: 1,
    justifyContent: "center",
    padding: 24,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    maxHeight: "70%",
    padding: 18,
  },
  modalTitle: { color: colors.ink, fontSize: 18, fontWeight: "700", marginBottom: 8 },
  categoryModalScroll: { flexGrow: 0 },
  option: { borderBottomColor: colors.line, borderBottomWidth: 1, paddingVertical: 15 },
  optionText: { color: colors.ink, fontSize: 16 },
});
