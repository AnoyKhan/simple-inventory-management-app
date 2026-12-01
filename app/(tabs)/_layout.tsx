import { Tabs } from "expo-router";
import { Text } from "react-native";

import { useColorScheme } from "@/components/useColorScheme";
import Colors from "@/constants/Colors";

export default function TabLayout() {
  const colorScheme = useColorScheme();

  return (
    <Tabs
      backBehavior="history"
      screenOptions={{
        tabBarActiveTintColor: Colors[colorScheme].tint,
        headerShown: false,
        tabBarHideOnKeyboard: false,
      }}
    >
      <Tabs.Screen
        name="(dashboard)"
        options={{
          title: "Dashboard",
          tabBarIcon: ({ color }) => (
            <Text style={{ color, fontSize: 18 }}>H</Text>
          ),
        }}
      />
      <Tabs.Screen
        name="(products)"
        options={{
          title: "Products",
          tabBarIcon: ({ color }) => (
            <Text style={{ color, fontSize: 18 }}>P</Text>
          ),
        }}
      />
      <Tabs.Screen
        name="(add)"
        options={{
          title: "Add",
          tabBarIcon: ({ color }) => (
            <Text style={{ color, fontSize: 22 }}>+</Text>
          ),
        }}
      />
      <Tabs.Screen
        name="(transactions)"
        options={{
          title: "Transactions",
          tabBarIcon: ({ color }) => (
            <Text style={{ color, fontSize: 18 }}>≡</Text>
          ),
        }}
      />
      <Tabs.Screen
        name="(customers)"
        options={{
          title: "Customers",
          tabBarIcon: ({ color }) => (
            <Text style={{ color, fontSize: 18 }}>♙</Text>
          ),
        }}
      />
    </Tabs>
  );
}
