import { router, useLocalSearchParams } from "expo-router";
import { StyleSheet, Text } from "react-native";

import { Screen, colors } from "@/components/InventoryUI";
import ProductForm from "@/components/ProductForm";
import { useInventory } from "@/context/InventoryContext";
import { backOrReplace } from "@/utils/navigation";

export default function EditProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { loading, error, getProduct, updateProduct } = useInventory();
  if (loading)
    return (
      <Screen>
        <Text style={styles.missing}>Loading inventory...</Text>
      </Screen>
    );
  if (error)
    return (
      <Screen>
        <Text style={styles.missing}>{error}</Text>
      </Screen>
    );
  const product = getProduct(id);
  if (!product)
    return (
      <Screen>
        <Text style={styles.missing}>Product not found.</Text>
      </Screen>
    );
  const { id: _, ...initialValues } = product;
  return (
    <Screen>
      <ProductForm
        initialValues={initialValues}
        allowQuantityEdit={false}
        submitLabel="Save Changes"
        onCancel={() => backOrReplace("/products")}
        onSubmit={async (input) => {
          await updateProduct(product.id, input);
          router.replace(`/product/${product.id}`);
        }}
      />
    </Screen>
  );
}
const styles = StyleSheet.create({
  missing: { color: colors.ink, fontSize: 18, paddingTop: 30 },
});
