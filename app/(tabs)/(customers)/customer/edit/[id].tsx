import { router, useLocalSearchParams } from "expo-router";
import { Text } from "react-native";

import CustomerForm from "@/components/CustomerForm";
import { Screen, colors } from "@/components/InventoryUI";
import { useInventory } from "@/context/InventoryContext";
import { backOrReplace } from "@/utils/navigation";

export default function EditCustomerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { customers, updateCustomer } = useInventory();
  const customer = customers.find((item) => item.id === id);
  if (!customer) return <Screen><Text style={{ color: colors.ink, paddingTop: 30 }}>Customer not found.</Text></Screen>;
  return (
    <Screen>
      <CustomerForm
        initialValues={customer}
        submitLabel="Save Changes"
        onCancel={() => backOrReplace("/customers")}
        onSubmit={async (input) => {
          await updateCustomer(customer.id, input);
          router.replace(`/customer/${customer.id}`);
        }}
      />
    </Screen>
  );
}
