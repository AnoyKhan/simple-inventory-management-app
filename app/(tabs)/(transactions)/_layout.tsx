import { Stack } from "expo-router";

export const unstable_settings = {
  anchor: "transactions",
};

export default function TransactionsTabLayout() {
  return (
    <Stack
      screenOptions={{
        headerTintColor: "#17202A",
        headerBackTitle: "Back",
      }}
    >
      <Stack.Screen
        name="transactions"
        options={{ title: "Transaction History" }}
      />
    </Stack>
  );
}
