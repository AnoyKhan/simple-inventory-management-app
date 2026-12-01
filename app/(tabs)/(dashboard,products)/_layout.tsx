import { Stack } from "expo-router";

export const unstable_settings = {
  anchor: "index",
  products: { anchor: "products" },
};

export default function ProductNavigationLayout({
  segment,
}: {
  segment: string;
}) {
  const rootRoute = segment === "(products)" ? "products" : "index";

  return (
    <Stack
      screenOptions={{
        headerTintColor: "#17202A",
        headerBackTitle: "Back",
      }}
    >
      <Stack.Screen name={rootRoute} options={{ headerShown: false }} />
      <Stack.Screen
        name="product/[id]"
        options={{ title: "Product Details" }}
      />
      <Stack.Screen name="edit/[id]" options={{ title: "Edit Product" }} />
      <Stack.Screen name="stock-in/[id]" options={{ title: "Stock In" }} />
      <Stack.Screen name="stock-out/[id]" options={{ title: "Stock Out" }} />
      <Stack.Screen name="stock-damage/[id]" options={{ title: "Damage" }} />
    </Stack>
  );
}
