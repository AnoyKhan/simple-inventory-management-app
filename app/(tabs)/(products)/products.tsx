import { router } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Keyboard,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  EmptyState,
  PrimaryButton,
  ProductCard,
  Screen,
  SearchBar,
  InputField,
  colors,
} from "@/components/InventoryUI";
import { useInventory } from "@/context/InventoryContext";

export default function ProductsScreen() {
  const { products, loading, error, getStockStatus } = useInventory();
  const [search, setSearch] = useState("");
  const [stockFilter, setStockFilter] = useState<"ALL" | "IN" | "LOW" | "OUT">("ALL");
  const [category, setCategory] = useState("All");
  const [categorySelectorOpen, setCategorySelectorOpen] = useState(false);
  const [sort, setSort] = useState("NAME_ASC");
  const [minimumPrice, setMinimumPrice] = useState("");
  const [maximumPrice, setMaximumPrice] = useState("");
  const maximumPriceInputRef = useRef<TextInput | null>(null);
  const categories = useMemo(
    () => [
      "All",
      ...new Set(
        products
          .map((product) => product.category)
          .filter((value) => value !== "All"),
      ),
    ],
    [products],
  );
  useEffect(() => {
    if (category !== "All" && !categories.includes(category)) {
      setCategory("All");
    }
  }, [categories, category]);
  const filtered = useMemo(
    () => {
      const result = products.filter((product) => {
        const matchesSearch = `${product.name} ${product.category}`
          .toLowerCase()
          .includes(search.trim().toLowerCase());
        const matchesCategory = category === "All" || product.category === category;
        const minimum = minimumPrice.trim() === "" ? 0 : Number(minimumPrice);
        const maximum =
          maximumPrice.trim() === "" ? Number.POSITIVE_INFINITY : Number(maximumPrice);
        const matchesPrice =
          Number.isFinite(minimum) &&
          (maximum === Number.POSITIVE_INFINITY || Number.isFinite(maximum)) &&
          product.price >= minimum &&
          product.price <= maximum;
        const matchesStock =
          stockFilter === "ALL" ||
          (stockFilter === "OUT" && product.quantity === 0) ||
          (stockFilter === "LOW" &&
            product.quantity > 0 &&
            product.quantity <= product.lowStockThreshold) ||
          (stockFilter === "IN" && product.quantity > 0);
        return matchesSearch && matchesCategory && matchesStock && matchesPrice;
      });
      return result.sort((a, b) => {
        if (sort === "NAME_DESC") return b.name.localeCompare(a.name);
        if (sort === "PRICE_ASC") return a.price - b.price;
        if (sort === "PRICE_DESC") return b.price - a.price;
        if (sort === "QTY_ASC") return a.quantity - b.quantity;
        if (sort === "QTY_DESC") return b.quantity - a.quantity;
        return a.name.localeCompare(b.name);
      });
    },
    [category, maximumPrice, minimumPrice, products, search, sort, stockFilter],
  );
  const clearFilters = () => {
    setSearch("");
    setCategory("All");
    setStockFilter("ALL");
    setSort("NAME_ASC");
    setMinimumPrice("");
    setMaximumPrice("");
  };
  const openCategorySelector = () => {
    Keyboard.dismiss();
    setCategorySelectorOpen(true);
  };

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
              onPress={() =>
                router.push({
                  pathname: "/product/[id]",
                  params: { id: item.id },
                })
              }
            />
          )}
          ListHeaderComponent={
            <View style={styles.header}>
              <Text style={styles.title}>Products</Text>
              <Text style={styles.subtitle}>
                {filtered.length} matching of {products.length} items
              </Text>
              <SearchBar value={search} onChangeText={setSearch} />
              <View style={styles.priceRow}>
                <View style={styles.priceField}>
                  <InputField
                    label="Min price (BDT)"
                    value={minimumPrice}
                    onChangeText={setMinimumPrice}
                    placeholder="0.00"
                    keyboardType="decimal-pad"
                    nextInputRef={maximumPriceInputRef}
                  />
                </View>
                <View style={styles.priceField}>
                  <InputField
                    label="Max price (BDT)"
                    value={maximumPrice}
                    onChangeText={setMaximumPrice}
                    placeholder="Any"
                    keyboardType="decimal-pad"
                    inputRef={maximumPriceInputRef}
                  />
                </View>
              </View>
              <View style={styles.filterRow}>
                {[
                  ["ALL", "All"],
                  ["IN", "In Stock"],
                  ["LOW", "Low Stock"],
                  ["OUT", "Out"],
                ].map(([value, label]) => (
                  <Pressable
                    key={value}
                    onPress={() => setStockFilter(value as typeof stockFilter)}
                    style={[styles.filter, stockFilter === value && styles.activeFilter]}
                  >
                    <Text style={[styles.filterText, stockFilter === value && styles.activeFilterText]}>
                      {label}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <Text style={styles.dropdownLabel}>Category</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Category: ${category}`}
                onPress={openCategorySelector}
                style={styles.categorySelector}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    styles.categorySelectorText,
                    category === "All" && styles.categorySelectorPlaceholder,
                  ]}
                >
                  {category}
                </Text>
                <Text style={styles.categorySelectorChevron}>⌄</Text>
              </Pressable>
              <View style={styles.filterRow}>
                {[
                  ["NAME_ASC", "A-Z"],
                  ["NAME_DESC", "Z-A"],
                  ["PRICE_ASC", "Price ↑"],
                  ["PRICE_DESC", "Price ↓"],
                  ["QTY_ASC", "Qty ↑"],
                  ["QTY_DESC", "Qty ↓"],
                ].map(([value, label]) => (
                  <Pressable
                    key={value}
                    onPress={() => setSort(value)}
                    style={[styles.filter, sort === value && styles.activeFilter]}
                  >
                    <Text style={[styles.filterText, sort === value && styles.activeFilterText]}>
                      {label}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <PrimaryButton title="Clear Filters" onPress={clearFilters} secondary />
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
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          ListFooterComponent={
            <PrimaryButton
              title="Add Product"
              onPress={() => router.push("/add")}
            />
          }
        />
        <Modal
          visible={categorySelectorOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setCategorySelectorOpen(false)}
        >
          <View style={styles.categoryModalBackdrop}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close category selector"
              style={StyleSheet.absoluteFill}
              onPress={() => setCategorySelectorOpen(false)}
            />
            <View style={styles.categoryModalCard}>
              <Text style={styles.categoryModalTitle}>Select category</Text>
              <ScrollView
                bounces={false}
                showsVerticalScrollIndicator
                style={styles.categoryModalScroll}
                keyboardShouldPersistTaps="handled"
              >
                {categories.map((value) => (
                  <Pressable
                    key={value}
                    accessibilityRole="button"
                    onPress={() => {
                      setCategory(value);
                      setCategorySelectorOpen(false);
                    }}
                    style={[
                      styles.categoryOption,
                      category === value && styles.categoryOptionActive,
                    ]}
                  >
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.categoryOptionText,
                        category === value && styles.categoryOptionTextActive,
                      ]}
                    >
                      {value}
                    </Text>
                    {category === value ? (
                      <Text style={styles.categoryOptionCheck}>✓</Text>
                    ) : null}
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          </View>
        </Modal>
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
  filterRow: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginBottom: 8 },
  filter: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 9,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  activeFilter: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterText: { color: colors.ink, fontSize: 12, fontWeight: "700" },
  activeFilterText: { color: "#FFFFFF" },
  priceRow: { flexDirection: "row", gap: 8 },
  priceField: { flex: 1, minWidth: 0 },
  dropdownLabel: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 7,
  },
  categorySelector: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 11,
    borderWidth: 1,
    flexDirection: "row",
    height: 50,
    justifyContent: "space-between",
    marginBottom: 8,
    paddingHorizontal: 14,
  },
  categorySelectorText: {
    color: colors.ink,
    flex: 1,
    fontSize: 16,
  },
  categorySelectorPlaceholder: { color: colors.muted },
  categorySelectorChevron: {
    color: colors.primary,
    fontSize: 20,
    fontWeight: "700",
    marginLeft: 10,
  },
  categoryModalBackdrop: {
    backgroundColor: "rgba(0,0,0,0.35)",
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  categoryModalCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    maxHeight: "70%",
    padding: 18,
  },
  categoryModalTitle: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 8,
  },
  categoryModalScroll: { flexGrow: 0 },
  categoryOption: {
    alignItems: "center",
    borderBottomColor: colors.line,
    borderBottomWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 50,
  },
  categoryOptionActive: { backgroundColor: colors.primarySoft },
  categoryOptionText: {
    color: colors.ink,
    flex: 1,
    fontSize: 16,
  },
  categoryOptionTextActive: { color: colors.primary, fontWeight: "700" },
  categoryOptionCheck: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: "800",
  },
});
