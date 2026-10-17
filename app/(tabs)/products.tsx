import { router } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  EmptyState,
  PrimaryButton,
  ProductCard,
  Screen,
  SearchBar,
  colors,
} from "@/components/InventoryUI";
import { useInventory } from "@/context/InventoryContext";

export default function ProductsScreen() {
  const { products, loading, error, getStockStatus } = useInventory();
  const [search, setSearch] = useState("");
  const filtered = useMemo(
    () =>
      products.filter((product) =>
        `${product.name} ${product.category}`
          .toLowerCase()
          .includes(search.toLowerCase()),
      ),
    [products, search],
  );

  return (
    <Screen>
      <SafeAreaView edges={["top"]} style={styles.safeArea}>
        <FlatList
          data={filtered}
          keyExtractor={(product) => product.id}
          renderItem={({ item }) => (
            <ProductCard
              product={item}
              status={getStockStatus(item)}
              onPress={() => router.push(`/product/${item.id}`)}
            />
          )}
          ListHeaderComponent={
            <View style={styles.header}>
              <Text style={styles.title}>Products</Text>
              <Text style={styles.subtitle}>
                {products.length} items in your inventory
              </Text>
              <SearchBar value={search} onChangeText={setSearch} />
            </View>
          }
          ListEmptyComponent={
            loading ? (
              <Text style={styles.status}>Loading inventory...</Text>
            ) : error ? (
              <Text style={styles.status}>{error}</Text>
            ) : (
              <EmptyState message="Try a different search or add your first product." />
            )
          }
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListFooterComponent={
            <PrimaryButton
              title="Add Product"
              onPress={() => router.push("/add")}
            />
          }
        />
      </SafeAreaView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  list: { paddingBottom: 28, paddingTop: 24 },
  header: { marginBottom: 2 },
  status: { color: colors.muted, fontSize: 14, paddingVertical: 50 },
  title: { color: colors.ink, fontSize: 30, fontWeight: "800" },
  subtitle: {
    color: colors.muted,
    fontSize: 15,
    marginBottom: 20,
    marginTop: 6,
  },
});
