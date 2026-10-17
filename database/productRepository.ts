import { initializeDatabase } from "@/database/database";
import {
    Product,
    ProductInput,
    StockTransaction,
    StockTransactionType,
} from "@/types/product";

export type ProductRow = {
  id: number;
  name: string;
  category: string;
  price: number;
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
};

export type StockAdjustmentResult = {
  product: Product;
  transaction: StockTransaction;
};

function toProduct(row: ProductRow): Product {
  return {
    id: String(row.id),
    name: row.name,
    category: row.category,
    price: row.price,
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
  const row = await database.getFirstAsync<ProductRow>(
    "SELECT * FROM products WHERE id = ?",
    Number(id),
  );
  return row ? toProduct(row) : undefined;
}

export async function createProduct(input: ProductInput): Promise<Product> {
  const database = await initializeDatabase();
  const timestamp = new Date().toISOString();
  const result = await database.runAsync(
    `INSERT INTO products
      (name, category, price, quantity, low_stock_threshold, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    input.name,
    input.category,
    input.price,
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
  const database = await initializeDatabase();
  const result = await database.runAsync(
    `UPDATE products
     SET name = ?, category = ?, price = ?, quantity = ?,
         low_stock_threshold = ?, updated_at = ?
     WHERE id = ?`,
    input.name,
    input.category,
    input.price,
    input.quantity,
    input.lowStockThreshold,
    new Date().toISOString(),
    Number(id),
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
  await database.runAsync("DELETE FROM products WHERE id = ?", Number(id));
}

export async function updateStock(
  id: string,
  quantity: number,
): Promise<Product> {
  const database = await initializeDatabase();
  const result = await database.runAsync(
    `UPDATE products
     SET quantity = ?, updated_at = ?
     WHERE id = ? AND ? >= 0`,
    quantity,
    new Date().toISOString(),
    Number(id),
    quantity,
  );
  if (result.changes === 0) {
    throw new Error("Product not found or quantity is invalid.");
  }
  const product = await getProductById(id);
  if (!product) {
    throw new Error(
      "The stock was updated but the product could not be loaded.",
    );
  }
  return product;
}

export async function createStockTransaction(
  productId: string,
  productName: string,
  type: StockTransactionType,
  quantity: number,
  previousQuantity: number,
  newQuantity: number,
): Promise<StockTransaction> {
  const database = await initializeDatabase();
  const result = await database.runAsync(
    `INSERT INTO stock_transactions
      (product_id, product_name, type, quantity, previous_quantity, new_quantity, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    Number(productId),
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
  let adjustment: StockAdjustmentResult | undefined;

  await database.withTransactionAsync(async () => {
    const row = await database.getFirstAsync<ProductRow>(
      "SELECT * FROM products WHERE id = ?",
      Number(id),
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
      Number(id),
    );
    if (updateResult.changes === 0) {
      throw new Error("Product not found.");
    }

    const transactionResult = await database.runAsync(
      `INSERT INTO stock_transactions
        (product_id, product_name, type, quantity, previous_quantity, new_quantity, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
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
  const rows = await database.getAllAsync<StockTransactionRow>(
    "SELECT * FROM stock_transactions WHERE product_id = ? ORDER BY created_at DESC, id DESC",
    Number(productId),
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
