import { router } from "expo-router";
import { StyleSheet, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Screen, colors } from "@/components/InventoryUI";
import ProductForm from "@/components/ProductForm";
import { useInventory } from "@/context/InventoryContext";
import { backOrReplace } from "@/utils/navigation";

export default function AddProductScreen() {
  const { addProduct } = useInventory();

  return (
    <Screen>
      <SafeAreaView edges={["top", "bottom"]} style={styles.safeArea}>
        <Text style={styles.intro}>
          Add a product to start tracking its stock.
        </Text>
        <ProductForm
          submitLabel="Save Product"
          onCancel={() => backOrReplace("/products")}
          onSubmit={async (input) => {
            const product = await addProduct(input);
            router.replace({
              pathname: "/(tabs)/(products)/product/[id]",
              params: { id: product.id },
            });
          }}
        />
      </SafeAreaView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  intro: {
    color: colors.muted,
    fontSize: 15,
    flexShrink: 0,
    marginBottom: 4,
    paddingTop: 18,
  },
});
