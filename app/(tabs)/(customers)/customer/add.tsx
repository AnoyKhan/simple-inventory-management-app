import { router } from "expo-router";
import { Text } from "react-native";

import CustomerForm from "@/components/CustomerForm";
import { Screen, colors } from "@/components/InventoryUI";
import { useInventory } from "@/context/InventoryContext";
import { backOrReplace } from "@/utils/navigation";

export default function AddCustomerScreen() {
  const { addCustomer } = useInventory();
  return (
    <Screen>
      <Text style={{ color: colors.muted, paddingTop: 18 }}>
        Add a customer to track purchases and payments.
      </Text>
      <CustomerForm
        submitLabel="Save Customer"
        onCancel={() => backOrReplace("/customers")}
        onSubmit={async (input) => {
          const customer = await addCustomer(input);
          router.replace(`/customer/${customer.id}`);
        }}
      />
    </Screen>
  );
}
