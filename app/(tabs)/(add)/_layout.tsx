import { Stack } from "expo-router";

export const unstable_settings = {
  anchor: "add",
};

export default function AddTabLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="add" />
    </Stack>
  );
}
