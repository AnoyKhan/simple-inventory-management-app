import { Stack } from "expo-router";

export const unstable_settings = {
  anchor: "customers",
};

export default function CustomersTabLayout() {
  return (
    <Stack
      screenOptions={{
        headerTintColor: "#17202A",
        headerBackTitle: "Back",
      }}
    >
      <Stack.Screen name="customers" options={{ headerShown: false }} />
      <Stack.Screen
        name="customer/[id]"
        options={{ title: "Customer Details" }}
      />
      <Stack.Screen name="customer/add" options={{ title: "Add Customer" }} />
      <Stack.Screen
        name="customer/edit/[id]"
        options={{ title: "Edit Customer" }}
      />
      <Stack.Screen
        name="customer/sale/[id]"
        options={{ title: "Customer Sale" }}
      />
      <Stack.Screen
        name="customer/payment/[id]"
        options={{ title: "Record Payment" }}
      />
    </Stack>
  );
}
