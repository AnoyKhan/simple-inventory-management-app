import { router } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  EmptyState,
  PrimaryButton,
  Screen,
  SearchBar,
  colors,
} from "@/components/InventoryUI";
import { useInventory } from "@/context/InventoryContext";
import { formatBdtFromCents } from "@/utils/currency";

export default function CustomersScreen() {
  const { customers, loading, error } = useInventory();
  const [search, setSearch] = useState("");
  const filtered = useMemo(
    () =>
      customers.filter((customer) =>
        `${customer.fullName} ${customer.phone}`
          .toLowerCase()
          .includes(search.trim().toLowerCase()),
      ),
    [customers, search],
  );
  const totalDue = customers.reduce(
    (total, customer) => total + customer.outstandingDueCents,
    0,
  );
  return (
    <Screen>
      <SafeAreaView edges={["top"]} style={styles.safeArea}>
        <FlatList
          data={filtered}
          keyExtractor={(customer) => customer.id}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.name}>{item.fullName}</Text>
              <Text style={styles.phone}>{item.phone}</Text>
              <Text style={styles.due}>
                Outstanding due: {formatBdtFromCents(item.outstandingDueCents)}
              </Text>
              <PrimaryButton
                title="View Customer"
                onPress={() =>
                  router.push({
                    pathname: "/customer/[id]",
                    params: { id: item.id },
                  })
                }
                secondary
              />
            </View>
          )}
          ListHeaderComponent={
            <View style={styles.header}>
              <Text style={styles.title}>Customers</Text>
              <Text style={styles.subtitle}>
                Total outstanding due: {formatBdtFromCents(totalDue)}
              </Text>
              <SearchBar value={search} onChangeText={setSearch} />
              <PrimaryButton
                title="Add Customer"
                onPress={() => router.push("/customer/add")}
              />
            </View>
          }
          ListEmptyComponent={
            loading ? (
              <Text style={styles.status}>Loading customers...</Text>
            ) : error ? (
              <Text style={styles.status}>{error}</Text>
            ) : (
              <EmptyState message="No customers match your search." />
            )
          }
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        />
      </SafeAreaView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  list: { paddingBottom: 28, paddingTop: 24 },
  header: { gap: 12, marginBottom: 18 },
  title: { color: colors.ink, fontSize: 30, fontWeight: "800" },
  subtitle: { color: colors.muted, fontSize: 15 },
  card: { backgroundColor: colors.surface, borderRadius: 14, gap: 7, marginBottom: 10, padding: 15 },
  name: { color: colors.ink, fontSize: 17, fontWeight: "700" },
  phone: { color: colors.muted, fontSize: 14 },
  due: { color: colors.warning, fontSize: 14, fontWeight: "700", marginBottom: 6 },
  status: { color: colors.muted, paddingVertical: 50 },
});
