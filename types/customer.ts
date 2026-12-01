export type Customer = {
  id: string;
  fullName: string;
  phone: string;
  address?: string;
  email?: string;
  createdAt: string;
};

export type CustomerInput = Omit<Customer, "id" | "createdAt">;

export type CustomerPurchase = {
  id: string;
  customerId: string;
  productId: string;
  productName: string;
  quantity: number;
  unitSellingPriceCents: number;
  unitPurchaseCostCents?: number;
  totalAmountCents: number;
  paidAmountCents: number;
  dueAmountCents: number;
  purchaseDate: string;
};

export type CustomerPayment = {
  id: string;
  customerId: string;
  purchaseId: string;
  amountCents: number;
  paidAt: string;
};

export type CustomerSummary = Customer & {
  outstandingDueCents: number;
};
