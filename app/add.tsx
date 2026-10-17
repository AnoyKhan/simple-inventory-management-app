import { router } from "expo-router";
import { StyleSheet, Text } from "react-native";

import { Screen, colors } from "@/components/InventoryUI";
import ProductForm from "@/components/ProductForm";
import { useInventory } from "@/context/InventoryContext";

export default function AddProductScreen() {
  const { addProduct } = useInventory();

  return (
    <Screen>
      <Text style={styles.intro}>
        Add a product to start tracking its stock.
      </Text>
      <ProductForm
        submitLabel="Save Product"
        onCancel={() => router.back()}
        onSubmit={async (input) => {
          const product = await addProduct(input);
          router.replace(`/product/${product.id}`);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { color: colors.muted, fontSize: 15, paddingTop: 18 },
});
