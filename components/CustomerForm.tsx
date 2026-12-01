import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from "react-native";

import { InputField, PrimaryButton } from "@/components/InventoryUI";
import { CustomerInput } from "@/types/customer";

export default function CustomerForm({
  initialValues,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initialValues?: CustomerInput;
  submitLabel: string;
  onSubmit: (input: CustomerInput) => Promise<void>;
  onCancel: () => void;
}) {
  const [values, setValues] = useState<CustomerInput>({
    fullName: initialValues?.fullName ?? "",
    phone: initialValues?.phone ?? "",
    address: initialValues?.address ?? "",
    email: initialValues?.email ?? "",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const update = (key: keyof CustomerInput, value: string) =>
    setValues((current) => ({ ...current, [key]: value }));
  const submit = async () => {
    if (saving) return;
    if (!values.fullName.trim() || !values.phone.trim()) {
      setError("Full name and phone number are required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onSubmit({
        fullName: values.fullName.trim(),
        phone: values.phone.trim(),
        address: values.address?.trim() || undefined,
        email: values.email?.trim() || undefined,
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save customer.");
    } finally {
      setSaving(false);
    }
  };
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <InputField
          label="Full Name"
          value={values.fullName}
          onChangeText={(value) => update("fullName", value)}
          placeholder="e.g. Alex Johnson"
        />
        <InputField
          label="Phone Number"
          value={values.phone}
          onChangeText={(value) => update("phone", value)}
          placeholder="e.g. 555-0100"
          keyboardType="phone-pad"
        />
        <InputField
          label="Address (optional)"
          value={values.address}
          onChangeText={(value) => update("address", value)}
          placeholder="Street address"
        />
        <InputField
          label="Email (optional)"
          value={values.email}
          onChangeText={(value) => update("email", value)}
          placeholder="name@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <InputField label="" error={error} editable={false} style={styles.hidden} />
        <PrimaryButton title={saving ? "Saving..." : submitLabel} onPress={submit} disabled={saving} />
        <PrimaryButton title="Cancel" onPress={onCancel} secondary disabled={saving} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { gap: 4, paddingBottom: 30, paddingTop: 18 },
  hidden: { backgroundColor: "transparent", borderWidth: 0, height: 18, padding: 0 },
});
