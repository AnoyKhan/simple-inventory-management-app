import { router, useLocalSearchParams } from "expo-router";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";

import { PrimaryButton, Screen, colors } from "@/components/InventoryUI";
import { useInventory } from "@/context/InventoryContext";
import { useEffect, useState } from "react";
import { CustomerPayment, CustomerPurchase } from "@/types/customer";
import { formatBdtFromCents } from "@/utils/currency";
import { backOrReplace } from "@/utils/navigation";

export default function CustomerDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    customers,
    loading,
    deleteCustomer,
    getCustomerPurchases,
    getCustomerPayments,
  } = useInventory();
  const customer = customers.find((item) => item.id === id);
  const [purchases, setPurchases] = useState<CustomerPurchase[]>([]);
  const [payments, setPayments] = useState<CustomerPayment[]>([]);
  useEffect(() => {
    if (id) {
      void Promise.all([getCustomerPurchases(id), getCustomerPayments(id)])
        .then(([loadedPurchases, loadedPayments]) => {
          setPurchases(loadedPurchases);
          setPayments(loadedPayments);
        })
        .catch(console.error);
    }
  }, [getCustomerPayments, getCustomerPurchases, id]);
  if (loading) return <Screen><Text style={styles.status}>Loading customer...</Text></Screen>;
  if (!customer) return <Screen><Text style={styles.status}>Customer not found.</Text></Screen>;
  return (
    <Screen>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      >
        <View style={styles.hero}>
          <Text style={styles.name}>{customer.fullName}</Text>
          <Text style={styles.meta}>{customer.phone}</Text>
          {customer.email ? <Text style={styles.meta}>{customer.email}</Text> : null}
          {customer.address ? <Text style={styles.meta}>{customer.address}</Text> : null}
          <Text style={styles.due}>Outstanding due: {formatBdtFromCents(customer.outstandingDueCents)}</Text>
        </View>
        <PrimaryButton title="Record Customer Sale" onPress={() => router.push(`/customer/sale/${customer.id}`)} />
        <PrimaryButton title="Edit Customer" onPress={() => router.push(`/customer/edit/${customer.id}`)} secondary />
        <Text style={styles.section}>Purchase History ({purchases.length})</Text>
        {purchases.length === 0 ? (
          <Text style={styles.status}>No purchases recorded.</Text>
        ) : (
          purchases.map((purchase) => (
            <View key={purchase.id} style={styles.purchase}>
              <Text style={styles.purchaseName}>{purchase.productName} × {purchase.quantity}</Text>
              <Text style={styles.meta}>
                Total {formatBdtFromCents(purchase.totalAmountCents)} · Paid {formatBdtFromCents(purchase.paidAmountCents)}
              </Text>
              <Text style={purchase.dueAmountCents ? styles.due : styles.paid}>
                {purchase.dueAmountCents ? `Due ${formatBdtFromCents(purchase.dueAmountCents)}` : "Paid in full"}
              </Text>
              {purchase.dueAmountCents ? (
                <PrimaryButton
                  title="Record Payment"
                  onPress={() => router.push(`/customer/payment/${customer.id}?purchaseId=${purchase.id}`)}
                  secondary
                />
              ) : null}
            </View>
          ))
        )}
        <Text style={styles.section}>Payment History ({payments.length})</Text>
        {payments.length === 0 ? (
          <Text style={styles.status}>No payments recorded.</Text>
        ) : (
          payments.map((payment) => (
            <View key={payment.id} style={styles.purchase}>
              <Text style={styles.purchaseName}>{formatBdtFromCents(payment.amountCents)}</Text>
              <Text style={styles.meta}>
                {new Date(payment.paidAt).toLocaleString()}
              </Text>
            </View>
          ))
        )}
        <PrimaryButton
          title="Delete Customer"
          onPress={() =>
            Alert.alert("Delete customer?", "Customers with purchase history cannot be deleted.", [
              { text: "Cancel", style: "cancel" },
              {
                text: "Delete",
                style: "destructive",
                onPress: async () => {
                  try {
                    await deleteCustomer(customer.id);
                    backOrReplace("/customers");
                  } catch (cause) {
                    Alert.alert("Unable to delete customer", cause instanceof Error ? cause.message : "Please try again.");
                  }
                },
              },
            ])
          }
          danger
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { flexGrow: 1, gap: 12, paddingBottom: 30, paddingTop: 22 },
  hero: { backgroundColor: colors.surface, borderRadius: 16, gap: 6, padding: 20 },
  name: { color: colors.ink, fontSize: 24, fontWeight: "800" },
  meta: { color: colors.muted, fontSize: 14 },
  due: { color: colors.warning, fontWeight: "800", marginTop: 8 },
  paid: { color: colors.primary, fontWeight: "700", marginTop: 6 },
  section: { color: colors.ink, fontSize: 20, fontWeight: "700", marginTop: 12 },
  purchase: { backgroundColor: colors.surface, borderRadius: 14, gap: 5, padding: 15 },
  purchaseName: { color: colors.ink, fontSize: 16, fontWeight: "700" },
  status: { color: colors.muted, paddingTop: 30 },
});
