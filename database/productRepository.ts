import { initializeDatabase } from "@/database/database";
import {
    Product,
    ProductInput,
    StockTransaction,
    StockTransactionType,
    DamageReason,
} from "@/types/product";

export type ProductRow = {
  id: number;
  name: string;
  category: string;
  price: number;
  purchase_cost_cents: number | null;
  quantity: number;
  low_stock_threshold: number;
  created_at: string;
  updated_at: string;
};

type StockTransactionRow = {
  id: number;
  product_id: number;
  product_name: string;
  type: StockTransactionType;
  quantity: number;
  previous_quantity: number;
  new_quantity: number;
  created_at: string;
  damage_reason: DamageReason | null;
  damage_note: string | null;
  source: "GENERAL" | "SALE" | "DIRECT_STOCK_OUT";
  unit_selling_price_cents: number | null;
  unit_purchase_cost_cents: number | null;
  total_value_cents: number | null;
  sale_id: number | null;
};

export type StockAdjustmentResult = {
  product: Product;
  transaction: StockTransaction;
};

function parseProductId(id: string): number {
  const numericId = Number(id);
  if (!Number.isSafeInteger(numericId) || numericId <= 0) {
    throw new Error("Product not found.");
  }
  return numericId;
}

function validateProductInput(input: ProductInput): void {
  if (!input.name.trim() || !input.category.trim()) {
    throw new Error("Product name and category are required.");
  }
  if (!Number.isFinite(input.price) || input.price < 0) {
    throw new Error("Price must be a valid non-negative number.");
  }
  if (
    input.purchaseCost != null &&
    (!Number.isFinite(input.purchaseCost) || input.purchaseCost < 0)
  ) {
    throw new Error("Purchase cost must be a valid non-negative number.");
  }
  if (
    !Number.isSafeInteger(input.quantity) ||
    input.quantity < 0 ||
    !Number.isSafeInteger(input.lowStockThreshold) ||
    input.lowStockThreshold < 0
  ) {
    throw new Error("Quantity and low stock threshold must be whole numbers.");
  }
}

function validateTransactionValues(
  quantity: number,
  previousQuantity: number,
  newQuantity: number,
): void {
  if (
    !Number.isSafeInteger(quantity) ||
    quantity <= 0 ||
    !Number.isSafeInteger(previousQuantity) ||
    previousQuantity < 0 ||
    !Number.isSafeInteger(newQuantity) ||
    newQuantity < 0
  ) {
    throw new Error("Transaction quantities are invalid.");
  }
}

function toProduct(row: ProductRow): Product {
  return {
    id: String(row.id),
    name: row.name,
    category: row.category,
    price: row.price,
    purchaseCost:
      row.purchase_cost_cents == null ? null : row.purchase_cost_cents / 100,
    quantity: row.quantity,
    lowStockThreshold: row.low_stock_threshold,
  };
}

function toStockTransaction(row: StockTransactionRow): StockTransaction {
  return {
    id: String(row.id),
    productId: String(row.product_id),
    productName: row.product_name,
    type: row.type,
    quantity: row.quantity,
    previousQuantity: row.previous_quantity,
    newQuantity: row.new_quantity,
    createdAt: row.created_at,
    damageReason: row.damage_reason ?? undefined,
    damageNote: row.damage_note ?? undefined,
    source: row.source ?? "GENERAL",
    unitSellingPriceCents: row.unit_selling_price_cents ?? undefined,
    unitPurchaseCostCents: row.unit_purchase_cost_cents ?? undefined,
    totalValueCents: row.total_value_cents ?? undefined,
    saleId: row.sale_id == null ? undefined : String(row.sale_id),
  };
}

export async function getProducts(): Promise<Product[]> {
  const database = await initializeDatabase();
  const rows = await database.getAllAsync<ProductRow>(
    "SELECT * FROM products ORDER BY created_at DESC, id DESC",
  );
  return rows.map(toProduct);
}

export async function getProductById(id: string): Promise<Product | undefined> {
  const database = await initializeDatabase();
  const numericId = parseProductId(id);
  const row = await database.getFirstAsync<ProductRow>(
    "SELECT * FROM products WHERE id = ?",
    numericId,
  );
  return row ? toProduct(row) : undefined;
}

export async function getProductPurchaseCostCents(
  id: string,
): Promise<number | null> {
  const database = await initializeDatabase();
  const numericId = parseProductId(id);
  const row = await database.getFirstAsync<{
    purchase_cost_cents: number | null;
  }>("SELECT purchase_cost_cents FROM products WHERE id = ?", numericId);
  if (!row) throw new Error("Product not found.");
  return row.purchase_cost_cents;
}

export async function createProduct(input: ProductInput): Promise<Product> {
  validateProductInput(input);
  const database = await initializeDatabase();
  const duplicate = await database.getFirstAsync<{ id: number }>(
    "SELECT id FROM products WHERE LOWER(name) = LOWER(?) LIMIT 1",
    input.name.trim(),
  );
  if (duplicate) {
    throw new Error("A product with this name already exists.");
  }
  const timestamp = new Date().toISOString();
  const result = await database.runAsync(
    `INSERT INTO products
      (name, category, price, purchase_cost_cents, quantity, low_stock_threshold, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    input.name.trim(),
    input.category.trim(),
    input.price,
    input.purchaseCost == null ? null : Math.round(input.purchaseCost * 100),
    input.quantity,
    input.lowStockThreshold,
    timestamp,
    timestamp,
  );
  const product = await getProductById(String(result.lastInsertRowId));
  if (!product) {
    throw new Error("The product was created but could not be loaded.");
  }
  return product;
}

export async function updateProduct(
  id: string,
  input: ProductInput,
): Promise<Product> {
  validateProductInput(input);
  const database = await initializeDatabase();
  const numericId = parseProductId(id);
  const existing = await database.getFirstAsync<ProductRow>(
    "SELECT * FROM products WHERE id = ?",
    numericId,
  );
  if (!existing) {
    throw new Error("Product not found.");
  }
  if (input.quantity !== existing.quantity) {
    throw new Error("Use stock operations to change product quantity.");
  }
  const duplicate = await database.getFirstAsync<{ id: number }>(
    "SELECT id FROM products WHERE LOWER(name) = LOWER(?) AND id != ? LIMIT 1",
    input.name.trim(),
    numericId,
  );
  if (duplicate) {
    throw new Error("A product with this name already exists.");
  }
  const result = await database.runAsync(
    `UPDATE products
     SET name = ?, category = ?, price = ?, purchase_cost_cents = ?, quantity = ?,
         low_stock_threshold = ?, updated_at = ?
     WHERE id = ?`,
    input.name.trim(),
    input.category.trim(),
    input.price,
    input.purchaseCost == null ? null : Math.round(input.purchaseCost * 100),
    input.quantity,
    input.lowStockThreshold,
    new Date().toISOString(),
    numericId,
  );
  if (result.changes === 0) {
    throw new Error("Product not found.");
  }
  const product = await getProductById(id);
  if (!product) {
    throw new Error("The product was updated but could not be loaded.");
  }
  return product;
}

export async function deleteProduct(id: string): Promise<void> {
  const database = await initializeDatabase();
  const result = await database.runAsync(
    "DELETE FROM products WHERE id = ?",
    parseProductId(id),
  );
  if (result.changes === 0) {
    throw new Error("Product not found.");
  }
}

export async function updateStock(
  id: string,
  quantity: number,
): Promise<Product> {
  parseProductId(id);
  if (!Number.isSafeInteger(quantity) || quantity < 0) {
    throw new Error("Quantity must be a non-negative whole number.");
  }
  const currentProduct = await getProductById(id);
  if (!currentProduct) {
    throw new Error("Product not found.");
  }
  if (currentProduct.quantity === quantity) return currentProduct;
  const adjustment = await adjustStockAndCreateTransaction(
    id,
    quantity - currentProduct.quantity,
  );
  return adjustment.product;
}

export async function createStockTransaction(
  productId: string,
  productName: string,
  type: StockTransactionType,
  quantity: number,
  previousQuantity: number,
  newQuantity: number,
): Promise<StockTransaction> {
  const numericProductId = parseProductId(productId);
  if (!productName.trim()) {
    throw new Error("Product name is required.");
  }
  if (!["IN", "OUT", "DAMAGE"].includes(type)) {
    throw new Error("Transaction type is invalid.");
  }
  validateTransactionValues(quantity, previousQuantity, newQuantity);
  const database = await initializeDatabase();
  const result = await database.runAsync(
    `INSERT INTO stock_transactions
      (product_id, product_name, type, quantity, previous_quantity, new_quantity, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    numericProductId,
    productName,
    type,
    quantity,
    previousQuantity,
    newQuantity,
    new Date().toISOString(),
  );
  const transaction = await database.getFirstAsync<StockTransactionRow>(
    "SELECT * FROM stock_transactions WHERE id = ?",
    result.lastInsertRowId,
  );
  if (!transaction) {
    throw new Error("The transaction was created but could not be loaded.");
  }
  return toStockTransaction(transaction);
}

export async function adjustStockAndCreateTransaction(
  id: string,
  amount: number,
): Promise<StockAdjustmentResult> {
  const database = await initializeDatabase();
  const numericId = parseProductId(id);
  if (!Number.isSafeInteger(amount) || amount === 0) {
    throw new Error("Stock adjustment must be a non-zero whole number.");
  }
  let adjustment: StockAdjustmentResult | undefined;

  await database.withTransactionAsync(async () => {
    const row = await database.getFirstAsync<ProductRow>(
      "SELECT * FROM products WHERE id = ?",
      numericId,
    );
    if (!row) {
      throw new Error("Product not found.");
    }

    const newQuantity = row.quantity + amount;
    if (newQuantity < 0) {
      throw new Error("Stock cannot become negative.");
    }

    const type: StockTransactionType = amount >= 0 ? "IN" : "OUT";
    const quantity = Math.abs(amount);
    const timestamp = new Date().toISOString();
    const updateResult = await database.runAsync(
      `UPDATE products
       SET quantity = ?, updated_at = ?
       WHERE id = ?`,
      newQuantity,
      timestamp,
      numericId,
    );
    if (updateResult.changes === 0) {
      throw new Error("Product not found.");
    }

    const transactionResult = await database.runAsync(
      `INSERT INTO stock_transactions
        (product_id, product_name, type, quantity, previous_quantity, new_quantity, created_at, damage_reason, damage_note)
       VALUES (?, ?, ?, ?, ?, ?, ?, NULL, NULL)`,
      row.id,
      row.name,
      type,
      quantity,
      row.quantity,
      newQuantity,
      timestamp,
    );
    const transactionRow = await database.getFirstAsync<StockTransactionRow>(
      "SELECT * FROM stock_transactions WHERE id = ?",
      transactionResult.lastInsertRowId,
    );
    if (!transactionRow) {
      throw new Error("The transaction could not be recorded.");
    }

    adjustment = {
      product: toProduct({
        ...row,
        quantity: newQuantity,
        updated_at: timestamp,
      }),
      transaction: toStockTransaction(transactionRow),
    };
  });

  if (!adjustment) {
    throw new Error("The stock adjustment could not be completed.");
  }
  return adjustment;
}

export async function recordStockOut(
  id: string,
  quantity: number,
  unitSellingPriceCents: number,
  expectedPurchaseCostCents: number,
  confirmLoss: boolean,
): Promise<StockAdjustmentResult> {
  const database = await initializeDatabase();
  const numericId = parseProductId(id);
  if (!Number.isSafeInteger(quantity) || quantity <= 0) {
    throw new Error("Stock-out quantity must be a positive whole number.");
  }
  if (
    !Number.isSafeInteger(unitSellingPriceCents) ||
    unitSellingPriceCents < 0
  ) {
    throw new Error("Stock-out price must be a valid non-negative amount.");
  }
  if (
    !Number.isSafeInteger(expectedPurchaseCostCents) ||
    expectedPurchaseCostCents < 0
  ) {
    throw new Error("Product purchase cost is invalid.");
  }
  const totalValueCents = quantity * unitSellingPriceCents;
  if (!Number.isSafeInteger(totalValueCents)) {
    throw new Error("Stock-out total is too large.");
  }

  let adjustment: StockAdjustmentResult | undefined;
  await database.withTransactionAsync(async () => {
    const row = await database.getFirstAsync<ProductRow>(
      "SELECT * FROM products WHERE id = ?",
      numericId,
    );
    if (!row) throw new Error("Product not found.");
    if (row.purchase_cost_cents == null) {
      throw new Error(
        "Update the product's purchase cost before recording a Direct Stock Out.",
      );
    }
    if (row.purchase_cost_cents !== expectedPurchaseCostCents) {
      throw new Error(
        "The product's purchase cost changed. Review the sale and try again.",
      );
    }
    if (row.purchase_cost_cents > unitSellingPriceCents && !confirmLoss) {
      throw new Error(
        "Confirm the loss-making sale before recording Direct Stock Out.",
      );
    }
    if (!Number.isSafeInteger(quantity * row.purchase_cost_cents)) {
      throw new Error("Stock-out purchase cost is too large.");
    }
    if (quantity > row.quantity) {
      throw new Error("Stock-out quantity cannot exceed current stock.");
    }

    const newQuantity = row.quantity - quantity;
    const timestamp = new Date().toISOString();
    const updateResult = await database.runAsync(
      "UPDATE products SET quantity = ?, updated_at = ? WHERE id = ?",
      newQuantity,
      timestamp,
      numericId,
    );
    if (updateResult.changes === 0) throw new Error("Product not found.");

    const transactionResult = await database.runAsync(
      `INSERT INTO stock_transactions
        (product_id, product_name, type, quantity, previous_quantity,
         new_quantity, created_at, source, unit_selling_price_cents,
         unit_purchase_cost_cents, total_value_cents)
       VALUES (?, ?, 'OUT', ?, ?, ?, ?, 'DIRECT_STOCK_OUT', ?, ?, ?)`,
      row.id,
      row.name,
      quantity,
      row.quantity,
      newQuantity,
      timestamp,
      unitSellingPriceCents,
      row.purchase_cost_cents,
      totalValueCents,
    );
    const transactionRow = await database.getFirstAsync<StockTransactionRow>(
      "SELECT * FROM stock_transactions WHERE id = ?",
      transactionResult.lastInsertRowId,
    );
    if (!transactionRow) {
      throw new Error("The stock-out transaction could not be recorded.");
    }

    adjustment = {
      product: toProduct({
        ...row,
        quantity: newQuantity,
        updated_at: timestamp,
      }),
      transaction: toStockTransaction(transactionRow),
    };
  });

  if (!adjustment) throw new Error("The stock-out could not be completed.");
  return adjustment;
}

export async function recordDamage(
  id: string,
  quantity: number,
  reason: DamageReason,
  note?: string,
): Promise<StockAdjustmentResult> {
  const database = await initializeDatabase();
  const numericId = parseProductId(id);
  let adjustment: StockAdjustmentResult | undefined;

  await database.withTransactionAsync(async () => {
    const row = await database.getFirstAsync<ProductRow>(
      "SELECT * FROM products WHERE id = ?",
      numericId,
    );
    if (!row) throw new Error("Product not found.");
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new Error("Damage quantity must be a positive whole number.");
    }
    if (!["BROKEN", "EXPIRED", "OTHER"].includes(reason)) {
      throw new Error("Damage reason is invalid.");
    }
    if (quantity > row.quantity) {
      throw new Error("Damage quantity cannot exceed current stock.");
    }

    const newQuantity = row.quantity - quantity;
    const timestamp = new Date().toISOString();
    const updateResult = await database.runAsync(
      "UPDATE products SET quantity = ?, updated_at = ? WHERE id = ?",
      newQuantity,
      timestamp,
      numericId,
    );
    if (updateResult.changes === 0) throw new Error("Product not found.");

    const transactionResult = await database.runAsync(
      `INSERT INTO stock_transactions
        (product_id, product_name, type, quantity, previous_quantity, new_quantity, created_at, damage_reason, damage_note)
       VALUES (?, ?, 'DAMAGE', ?, ?, ?, ?, ?, ?)`,
      row.id,
      row.name,
      quantity,
      row.quantity,
      newQuantity,
      timestamp,
      reason,
      note?.trim() || null,
    );
    const transactionRow = await database.getFirstAsync<StockTransactionRow>(
      "SELECT * FROM stock_transactions WHERE id = ?",
      transactionResult.lastInsertRowId,
    );
    if (!transactionRow) throw new Error("The damage could not be recorded.");

    adjustment = {
      product: toProduct({ ...row, quantity: newQuantity, updated_at: timestamp }),
      transaction: toStockTransaction(transactionRow),
    };
  });

  if (!adjustment) throw new Error("The damage could not be completed.");
  return adjustment;
}

export type MonthlyBestSeller = {
  productName: string;
  quantity: number;
};

export async function getMonthlyBestSellers(
  start: string,
  end: string,
): Promise<MonthlyBestSeller[]> {
  const database = await initializeDatabase();
  return database.getAllAsync<MonthlyBestSeller>(
    `SELECT product_name AS productName, SUM(quantity) AS quantity
     FROM stock_transactions
     WHERE type = 'OUT' AND source IN ('SALE', 'DIRECT_STOCK_OUT')
       AND created_at >= ? AND created_at < ?
     GROUP BY product_id, product_name
     ORDER BY quantity DESC, productName COLLATE NOCASE ASC
     LIMIT 5`,
    start,
    end,
  );
}

export type MonthlyFinancialSummary = {
  revenueCents: number;
  costCents: number | null;
  profitCents: number | null;
  salesQuantity: number;
  salesTransactions: number;
  missingCostSales: number;
};

export type MonthlyRevenuePoint = {
  month: string;
  revenueCents: number;
};

export async function getMonthlyRevenueTrend(
  endMonth: string,
): Promise<MonthlyRevenuePoint[]> {
  const database = await initializeDatabase();
  const rows = await database.getAllAsync<MonthlyRevenuePoint>(
    `SELECT substr(sale_date, 1, 7) AS month,
            SUM(revenue_cents) AS revenueCents
     FROM (
       SELECT purchase_date AS sale_date,
              total_amount_cents AS revenue_cents
       FROM customer_purchases
       UNION ALL
       SELECT created_at AS sale_date,
              total_value_cents AS revenue_cents
       FROM stock_transactions
       WHERE type = 'OUT' AND source = 'DIRECT_STOCK_OUT'
     )
     WHERE sale_date < ?
     GROUP BY substr(sale_date, 1, 7)
     ORDER BY month DESC
     LIMIT 6`,
    endMonth,
  );
  return rows.reverse();
}

export async function getMonthlyFinancialSummary(
  start: string,
  end: string,
): Promise<MonthlyFinancialSummary> {
  const database = await initializeDatabase();
  const row = await database.getFirstAsync<{
    revenue: number | null;
    cost: number | null;
    quantity: number | null;
    transactions: number | null;
    missing_costs: number;
  }>(
    `WITH sales AS (
       SELECT quantity,
              total_amount_cents AS revenue_cents,
              unit_purchase_cost_cents AS unit_cost_cents
       FROM customer_purchases
       WHERE purchase_date >= ? AND purchase_date < ?
       UNION ALL
       SELECT quantity,
              total_value_cents AS revenue_cents,
              unit_purchase_cost_cents AS unit_cost_cents
       FROM stock_transactions
       WHERE type = 'OUT' AND source = 'DIRECT_STOCK_OUT'
         AND created_at >= ? AND created_at < ?
     )
     SELECT
       COALESCE(SUM(revenue_cents), 0) AS revenue,
       CASE WHEN COUNT(*) > 0 AND SUM(CASE WHEN unit_cost_cents IS NULL THEN 1 ELSE 0 END) = 0
         THEN SUM(quantity * unit_cost_cents) ELSE NULL END AS cost,
       COALESCE(SUM(quantity), 0) AS quantity,
       COUNT(*) AS transactions,
       COALESCE(SUM(CASE WHEN unit_cost_cents IS NULL THEN 1 ELSE 0 END), 0) AS missing_costs
     FROM sales`,
    start,
    end,
    start,
    end,
  );
  const revenueCents = row?.revenue ?? 0;
  const costCents = row?.cost ?? null;
  return {
    revenueCents,
    costCents,
    profitCents: costCents == null ? null : revenueCents - costCents,
    salesQuantity: row?.quantity ?? 0,
    salesTransactions: row?.transactions ?? 0,
    missingCostSales: row?.missing_costs ?? 0,
  };
}

export async function getAllTransactions(): Promise<StockTransaction[]> {
  const database = await initializeDatabase();
  const rows = await database.getAllAsync<StockTransactionRow>(
    "SELECT * FROM stock_transactions ORDER BY created_at DESC, id DESC",
  );
  return rows.map(toStockTransaction);
}

export async function getTransactionsByProductId(
  productId: string,
): Promise<StockTransaction[]> {
  const database = await initializeDatabase();
  const numericProductId = parseProductId(productId);
  const rows = await database.getAllAsync<StockTransactionRow>(
    "SELECT * FROM stock_transactions WHERE product_id = ? ORDER BY created_at DESC, id DESC",
    numericProductId,
  );
  return rows.map(toStockTransaction);
}

export async function searchProducts(query: string): Promise<Product[]> {
  const database = await initializeDatabase();
  const searchTerm = `%${query.trim()}%`;
  const rows = await database.getAllAsync<ProductRow>(
    `SELECT * FROM products
     WHERE name LIKE ? OR category LIKE ?
     ORDER BY created_at DESC, id DESC`,
    searchTerm,
    searchTerm,
  );
  return rows.map(toProduct);
}
