import { PropsWithChildren, RefObject } from "react";
import {
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    TextInputProps,
    View,
} from "react-native";

import { Product, StockStatus } from "@/types/product";
import { formatBdt } from "@/utils/currency";

export const colors = {
  background: "#F6F7F9",
  surface: "#FFFFFF",
  ink: "#17202A",
  muted: "#6B7280",
  line: "#E5E7EB",
  primary: "#176B5D",
  primarySoft: "#E3F1ED",
  danger: "#B42318",
  dangerSoft: "#FDE9E7",
  warning: "#A15C00",
  warningSoft: "#FFF1D6",
};

export function Screen({ children }: PropsWithChildren) {
  return <View style={styles.screen}>{children}</View>;
}

export function SectionTitle({ children }: PropsWithChildren) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

export function PrimaryButton({
  title,
  onPress,
  secondary = false,
  danger = false,
  disabled = false,
}: {
  title: string;
  onPress: () => void;
  secondary?: boolean;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        secondary && styles.secondaryButton,
        danger && styles.dangerButton,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Text
        style={[
          styles.buttonText,
          secondary && styles.secondaryText,
          danger && styles.dangerText,
        ]}
      >
        {title}
      </Text>
    </Pressable>
  );
}

export function StatCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: string | number;
  accent: string;
}) {
  return (
    <View style={styles.statCard}>
      <View style={[styles.statAccent, { backgroundColor: accent }]} />
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

export function StockBadge({ status }: { status: StockStatus }) {
  const isOut = status === "Out of Stock";
  const isLow = status === "Low Stock";
  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: isOut
            ? colors.dangerSoft
            : isLow
              ? colors.warningSoft
              : colors.primarySoft,
        },
      ]}
    >
      <Text
        style={[
          styles.badgeText,
          {
            color: isOut
              ? colors.danger
              : isLow
                ? colors.warning
                : colors.primary,
          },
        ]}
      >
        {status}
      </Text>
    </View>
  );
}

export function ProductCard({
  product,
  status,
  onPress,
}: {
  product: Product;
  status: StockStatus;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.productCard, pressed && styles.pressed]}
    >
      <View style={styles.productTop}>
        <View style={styles.productIcon}>
          <Text style={styles.productIconText}>{product.name.charAt(0)}</Text>
        </View>
        <View style={styles.productInfo}>
          <Text style={styles.productName} numberOfLines={1}>
            {product.name}
          </Text>
          <Text style={styles.productCategory}>{product.category}</Text>
          <Text style={styles.productCost}>
            Purchase cost:{" "}
            {product.purchaseCost == null
              ? "Unavailable"
              : formatBdt(product.purchaseCost)}
          </Text>
        </View>
        <StockBadge status={status} />
      </View>
      <View style={styles.productBottom}>
        <Text style={styles.price}>{formatBdt(product.price)}</Text>
        <Text style={styles.quantity}>{product.quantity} units</Text>
      </View>
    </Pressable>
  );
}

export function SearchBar({
  value,
  onChangeText,
}: {
  value: string;
  onChangeText: (value: string) => void;
}) {
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder="Search products"
      placeholderTextColor={colors.muted}
      style={styles.search}
      autoCapitalize="none"
      returnKeyType="search"
      submitBehavior="blurAndSubmit"
    />
  );
}

export function InputField({
  label,
  error,
  inputRef,
  nextInputRef,
  onSubmitEditing,
  returnKeyType,
  submitBehavior,
  ...props
}: TextInputProps & {
  label: string;
  error?: string;
  inputRef?: RefObject<TextInput | null>;
  nextInputRef?: RefObject<TextInput | null>;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...props}
        ref={inputRef}
        returnKeyType={nextInputRef ? "next" : returnKeyType ?? "done"}
        submitBehavior={
          submitBehavior ?? (nextInputRef ? "submit" : "blurAndSubmit")
        }
        onSubmitEditing={(event) => {
          onSubmitEditing?.(event);
          nextInputRef?.current?.focus();
        }}
        style={styles.input}
        placeholderTextColor={colors.muted}
      />
      <Text style={styles.error}>{error ?? " "}</Text>
    </View>
  );
}

export function FormError({ message }: { message: string }) {
  if (!message) return null;
  return <Text style={styles.error}>{message}</Text>;
}

export function EmptyState({ message }: { message: string }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyTitle}>Nothing here yet</Text>
      <Text style={styles.emptyText}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    color: colors.ink,
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 14,
  },
  button: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 12,
    minHeight: 52,
    justifyContent: "center",
    paddingHorizontal: 18,
  },
  secondaryButton: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderWidth: 1,
  },
  dangerButton: { backgroundColor: colors.dangerSoft },
  buttonText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  secondaryText: { color: colors.ink },
  dangerText: { color: colors.danger },
  pressed: { opacity: 0.78 },
  disabled: { opacity: 0.55 },
  statCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    flex: 1,
    minHeight: 110,
    padding: 14,
  },
  statAccent: { borderRadius: 4, height: 5, marginBottom: 14, width: 28 },
  statLabel: { color: colors.muted, fontSize: 12, marginBottom: 5 },
  statValue: { color: colors.ink, fontSize: 24, fontWeight: "800" },
  badge: { borderRadius: 7, paddingHorizontal: 8, paddingVertical: 5 },
  badgeText: { fontSize: 11, fontWeight: "700" },
  productCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    marginBottom: 10,
    padding: 15,
  },
  productTop: { alignItems: "center", flexDirection: "row" },
  productIcon: {
    alignItems: "center",
    backgroundColor: colors.primarySoft,
    borderRadius: 10,
    height: 42,
    justifyContent: "center",
    marginRight: 11,
    width: 42,
  },
  productIconText: { color: colors.primary, fontSize: 18, fontWeight: "800" },
  productInfo: { flex: 1 },
  productName: { color: colors.ink, fontSize: 16, fontWeight: "700" },
  productCategory: { color: colors.muted, fontSize: 13, marginTop: 3 },
  productCost: { color: colors.muted, fontSize: 12, marginTop: 4 },
  productBottom: {
    borderTopColor: colors.line,
    borderTopWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 14,
    paddingTop: 12,
  },
  price: { color: colors.ink, fontSize: 15, fontWeight: "700" },
  quantity: { color: colors.muted, fontSize: 14 },
  search: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 12,
    borderWidth: 1,
    color: colors.ink,
    fontSize: 15,
    height: 50,
    marginBottom: 16,
    paddingHorizontal: 15,
  },
  field: { marginBottom: 2 },
  label: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 7,
  },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 11,
    borderWidth: 1,
    color: colors.ink,
    fontSize: 16,
    height: 50,
    paddingHorizontal: 14,
  },
  error: { color: colors.danger, fontSize: 12, height: 18, marginTop: 3 },
  empty: { alignItems: "center", paddingVertical: 50 },
  emptyTitle: { color: colors.ink, fontSize: 17, fontWeight: "700" },
  emptyText: { color: colors.muted, marginTop: 7, textAlign: "center" },
});
