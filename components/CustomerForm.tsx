import { useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
} from "react-native";

import { FormError, InputField, PrimaryButton } from "@/components/InventoryUI";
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
  const phoneInputRef = useRef<TextInput | null>(null);
  const addressInputRef = useRef<TextInput | null>(null);
  const emailInputRef = useRef<TextInput | null>(null);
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
      behavior={Platform.OS === "android" ? "height" : undefined}
      style={styles.container}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
      >
        <InputField
          label="Full Name"
          value={values.fullName}
          onChangeText={(value) => update("fullName", value)}
          placeholder="e.g. Alex Johnson"
          nextInputRef={phoneInputRef}
        />
        <InputField
          label="Phone Number"
          value={values.phone}
          onChangeText={(value) => update("phone", value)}
          placeholder="e.g. 555-0100"
          keyboardType="phone-pad"
          inputRef={phoneInputRef}
          nextInputRef={addressInputRef}
        />
        <InputField
          label="Address (optional)"
          value={values.address}
          onChangeText={(value) => update("address", value)}
          placeholder="Street address"
          inputRef={addressInputRef}
          nextInputRef={emailInputRef}
        />
        <InputField
          label="Email (optional)"
          value={values.email}
          onChangeText={(value) => update("email", value)}
          placeholder="name@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          inputRef={emailInputRef}
        />
        <FormError message={error} />
        <PrimaryButton title={saving ? "Saving..." : submitLabel} onPress={submit} disabled={saving} />
        <PrimaryButton title="Cancel" onPress={onCancel} secondary disabled={saving} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { flex: 1 },
  content: { flexGrow: 1, gap: 4, paddingBottom: 30, paddingTop: 18 },
});
