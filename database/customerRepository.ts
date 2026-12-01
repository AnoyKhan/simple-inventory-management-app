import { initializeDatabase } from "@/database/database";
import {
  Customer,
  CustomerInput,
  CustomerPayment,
  CustomerPurchase,
  CustomerSummary,
} from "@/types/customer";

type CustomerRow = {
  id: number;
  full_name: string;
  phone: string;
  address: string | null;
  email: string | null;
  created_at: string;
};

type PurchaseRow = {
  id: number;
  customer_id: number;
  product_id: number;
  product_name: string;
  quantity: number;
  unit_selling_price_cents: number;
  unit_purchase_cost_cents: number | null;
  total_amount_cents: number;
  paid_amount_cents: number;
  purchase_date: string;
};

type PaymentRow = {
  id: number;
  customer_id: number;
  purchase_id: number;
  amount_cents: number;
  paid_at: string;
};

function customerId(id: string): number {
  const parsed = Number(id);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) throw new Error("Customer not found.");
  return parsed;
}

function mapCustomer(row: CustomerRow): Customer {
  return {
    id: String(row.id),
    fullName: row.full_name,
    phone: row.phone,
    address: row.address ?? undefined,
    email: row.email ?? undefined,
    createdAt: row.created_at,
  };
}

function mapPurchase(row: PurchaseRow): CustomerPurchase {
  return {
    id: String(row.id),
    customerId: String(row.customer_id),
    productId: String(row.product_id),
    productName: row.product_name,
    quantity: row.quantity,
    unitSellingPriceCents: row.unit_selling_price_cents,
    unitPurchaseCostCents: row.unit_purchase_cost_cents ?? undefined,
    totalAmountCents: row.total_amount_cents,
    paidAmountCents: row.paid_amount_cents,
    dueAmountCents: row.total_amount_cents - row.paid_amount_cents,
    purchaseDate: row.purchase_date,
  };
}

function mapPayment(row: PaymentRow): CustomerPayment {
  return {
    id: String(row.id),
    customerId: String(row.customer_id),
    purchaseId: String(row.purchase_id),
    amountCents: row.amount_cents,
    paidAt: row.paid_at,
  };
}

function validateCustomer(input: CustomerInput) {
  if (!input.fullName.trim() || !input.phone.trim()) {
    throw new Error("Full name and phone number are required.");
  }
}

export async function getCustomers(): Promise<CustomerSummary[]> {
  const database = await initializeDatabase();
  const rows = await database.getAllAsync<CustomerRow>(
    "SELECT * FROM customers ORDER BY full_name COLLATE NOCASE ASC",
  );
  const dueRows = await database.getAllAsync<{
    customer_id: number;
    due: number;
  }>(
    "SELECT customer_id, SUM(total_amount_cents - paid_amount_cents) AS due FROM customer_purchases GROUP BY customer_id",
  );
  const dueByCustomer = new Map(dueRows.map((row) => [row.customer_id, row.due]));
  return rows.map((row) => ({
    ...mapCustomer(row),
    outstandingDueCents: dueByCustomer.get(row.id) ?? 0,
  }));
}

export async function getCustomerById(id: string): Promise<Customer | undefined> {
  const database = await initializeDatabase();
  const row = await database.getFirstAsync<CustomerRow>(
    "SELECT * FROM customers WHERE id = ?",
    customerId(id),
  );
  return row ? mapCustomer(row) : undefined;
}

export async function createCustomer(input: CustomerInput): Promise<Customer> {
  validateCustomer(input);
  const database = await initializeDatabase();
  try {
    const result = await database.runAsync(
      `INSERT INTO customers (full_name, phone, address, email, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      input.fullName.trim(),
      input.phone.trim(),
      input.address?.trim() || null,
      input.email?.trim() || null,
      new Date().toISOString(),
    );
    const customer = await getCustomerById(String(result.lastInsertRowId));
    if (!customer) throw new Error("Customer could not be loaded.");
    return customer;
  } catch (cause) {
    if (cause instanceof Error && cause.message.toLowerCase().includes("unique")) {
      throw new Error("A customer with this name and phone already exists.");
    }
    throw cause;
  }
}

export async function updateCustomer(
  id: string,
  input: CustomerInput,
): Promise<Customer> {
  validateCustomer(input);
  const database = await initializeDatabase();
  const result = await database.runAsync(
    `UPDATE customers
     SET full_name = ?, phone = ?, address = ?, email = ?
     WHERE id = ?`,
    input.fullName.trim(),
    input.phone.trim(),
    input.address?.trim() || null,
    input.email?.trim() || null,
    customerId(id),
  );
  if (result.changes === 0) throw new Error("Customer not found.");
  const customer = await getCustomerById(id);
  if (!customer) throw new Error("Customer could not be loaded.");
  return customer;
}

export async function deleteCustomer(id: string): Promise<void> {
  const database = await initializeDatabase();
  const result = await database.runAsync(
    "DELETE FROM customers WHERE id = ?",
    customerId(id),
  );
  if (result.changes === 0) throw new Error("Customer not found.");
}

export async function getCustomerPurchases(id: string): Promise<CustomerPurchase[]> {
  const database = await initializeDatabase();
  const rows = await database.getAllAsync<PurchaseRow>(
    "SELECT * FROM customer_purchases WHERE customer_id = ? ORDER BY purchase_date DESC, id DESC",
    customerId(id),
  );
  return rows.map(mapPurchase);
}

export async function getCustomerPayments(id: string): Promise<CustomerPayment[]> {
  const database = await initializeDatabase();
  const rows = await database.getAllAsync<PaymentRow>(
    "SELECT * FROM customer_payments WHERE customer_id = ? ORDER BY paid_at DESC, id DESC",
    customerId(id),
  );
  return rows.map(mapPayment);
}

export type CustomerSaleInput = {
  customerId: string;
  productId: string;
  quantity: number;
  unitSellingPriceCents: number;
  paidAmountCents: number;
};

export async function createCustomerSale(
  input: CustomerSaleInput,
): Promise<CustomerPurchase> {
  const parsedCustomerId = customerId(input.customerId);
  const parsedProductId = Number(input.productId);
  if (!Number.isSafeInteger(parsedProductId) || parsedProductId <= 0) {
    throw new Error("Product not found.");
  }
  if (
    !Number.isSafeInteger(input.quantity) ||
    input.quantity <= 0 ||
    !Number.isSafeInteger(input.unitSellingPriceCents) ||
    input.unitSellingPriceCents < 0 ||
    !Number.isSafeInteger(input.paidAmountCents) ||
    input.paidAmountCents < 0
  ) {
    throw new Error("Sale values must be valid non-negative whole amounts.");
  }
  const totalAmountCents = input.quantity * input.unitSellingPriceCents;
  if (input.paidAmountCents > totalAmountCents) {
    throw new Error("Paid amount cannot exceed the sale total.");
  }
  const database = await initializeDatabase();
  let purchase: CustomerPurchase | undefined;
  await database.withTransactionAsync(async () => {
    const customer = await database.getFirstAsync<CustomerRow>(
      "SELECT * FROM customers WHERE id = ?",
      parsedCustomerId,
    );
    if (!customer) throw new Error("Customer not found.");
    const product = await database.getFirstAsync<{
      id: number;
      name: string;
      quantity: number;
      purchase_cost_cents: number | null;
    }>(
      "SELECT id, name, quantity, purchase_cost_cents FROM products WHERE id = ?",
      parsedProductId,
    );
    if (!product) throw new Error("Product not found.");
    if (product.purchase_cost_cents == null) {
      throw new Error(
        "Enter this product's purchase cost before recording a sale.",
      );
    }
    if (input.quantity > product.quantity) {
      throw new Error("Sale quantity cannot exceed current stock.");
    }
    const newQuantity = product.quantity - input.quantity;
    const timestamp = new Date().toISOString();
    await database.runAsync(
      "UPDATE products SET quantity = ?, updated_at = ? WHERE id = ?",
      newQuantity,
      timestamp,
      parsedProductId,
    );
    const purchaseResult = await database.runAsync(
      `INSERT INTO customer_purchases
       (customer_id, product_id, product_name, quantity, unit_selling_price_cents,
        unit_purchase_cost_cents, total_amount_cents, paid_amount_cents, purchase_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      parsedCustomerId,
      product.id,
      product.name,
      input.quantity,
      input.unitSellingPriceCents,
      product.purchase_cost_cents,
      totalAmountCents,
      input.paidAmountCents,
      timestamp,
    );
    const purchaseId = purchaseResult.lastInsertRowId;
    await database.runAsync(
      `INSERT INTO stock_transactions
       (product_id, product_name, type, quantity, previous_quantity, new_quantity,
        created_at, source, unit_selling_price_cents, unit_purchase_cost_cents,
        total_value_cents, sale_id)
       VALUES (?, ?, 'OUT', ?, ?, ?, ?, 'SALE', ?, ?, ?, ?)`,
      product.id,
      product.name,
      input.quantity,
      product.quantity,
      newQuantity,
      timestamp,
      input.unitSellingPriceCents,
      product.purchase_cost_cents,
      totalAmountCents,
      purchaseId,
    );
    if (input.paidAmountCents > 0) {
      await database.runAsync(
        `INSERT INTO customer_payments (customer_id, purchase_id, amount_cents, paid_at)
         VALUES (?, ?, ?, ?)`,
        parsedCustomerId,
        purchaseId,
        input.paidAmountCents,
        timestamp,
      );
    }
    const row = await database.getFirstAsync<PurchaseRow>(
      "SELECT * FROM customer_purchases WHERE id = ?",
      purchaseId,
    );
    if (!row) throw new Error("Sale could not be loaded.");
    purchase = mapPurchase(row);
  });
  if (!purchase) throw new Error("Sale could not be completed.");
  return purchase;
}

export async function recordCustomerPayment(
  customerIdValue: string,
  purchaseIdValue: string,
  amountCents: number,
): Promise<CustomerPurchase> {
  const parsedCustomerId = customerId(customerIdValue);
  const parsedPurchaseId = Number(purchaseIdValue);
  if (
    !Number.isSafeInteger(parsedPurchaseId) ||
    parsedPurchaseId <= 0 ||
    !Number.isSafeInteger(amountCents) ||
    amountCents <= 0
  ) {
    throw new Error("Payment amount is invalid.");
  }
  const database = await initializeDatabase();
  let purchase: CustomerPurchase | undefined;
  await database.withTransactionAsync(async () => {
    const row = await database.getFirstAsync<PurchaseRow>(
      "SELECT * FROM customer_purchases WHERE id = ? AND customer_id = ?",
      parsedPurchaseId,
      parsedCustomerId,
    );
    if (!row) throw new Error("Purchase not found.");
    const due = row.total_amount_cents - row.paid_amount_cents;
    if (amountCents > due) throw new Error("Payment cannot exceed the remaining due.");
    const timestamp = new Date().toISOString();
    await database.runAsync(
      "UPDATE customer_purchases SET paid_amount_cents = paid_amount_cents + ? WHERE id = ?",
      amountCents,
      parsedPurchaseId,
    );
    await database.runAsync(
      `INSERT INTO customer_payments (customer_id, purchase_id, amount_cents, paid_at)
       VALUES (?, ?, ?, ?)`,
      parsedCustomerId,
      parsedPurchaseId,
      amountCents,
      timestamp,
    );
    const updated = await database.getFirstAsync<PurchaseRow>(
      "SELECT * FROM customer_purchases WHERE id = ?",
      parsedPurchaseId,
    );
    if (!updated) throw new Error("Payment could not be loaded.");
    purchase = mapPurchase(updated);
  });
  if (!purchase) throw new Error("Payment could not be completed.");
  return purchase;
}
