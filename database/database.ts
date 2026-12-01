import * as SQLite from "expo-sqlite";

import { mockProducts } from "@/data/mockProducts";

const DATABASE_NAME = "inventory.db";
const DATABASE_VERSION = 2;

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function initializeDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = setupDatabase().catch((error: unknown) => {
      databasePromise = null;
      throw error;
    });
  }
  return databasePromise;
}

async function setupDatabase(): Promise<SQLite.SQLiteDatabase> {
  const database = await SQLite.openDatabaseAsync(DATABASE_NAME);
  const versionRow = await database.getFirstAsync<{ user_version: number }>(
    "PRAGMA user_version",
  );
  const previousVersion = versionRow?.user_version ?? 0;

  await database.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      price REAL NOT NULL,
      purchase_cost_cents INTEGER,
      quantity INTEGER NOT NULL DEFAULT 0,
      low_stock_threshold INTEGER NOT NULL DEFAULT 5,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS stock_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      product_name TEXT NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('IN', 'OUT', 'DAMAGE')),
      quantity INTEGER NOT NULL,
      previous_quantity INTEGER NOT NULL,
      new_quantity INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      damage_reason TEXT,
      damage_note TEXT
    );
  `);
  const productColumns = await database.getAllAsync<{ name: string }>(
    "PRAGMA table_info(products)",
  );
  if (!productColumns.some((column) => column.name === "purchase_cost_cents")) {
    await database.execAsync(
      "ALTER TABLE products ADD COLUMN purchase_cost_cents INTEGER;",
    );
  }
  const transactionSchema = await database.getFirstAsync<{ sql: string }>(
    "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'stock_transactions'",
  );
  if (!transactionSchema?.sql.includes("'DAMAGE'")) {
    await database.execAsync(`
      ALTER TABLE stock_transactions RENAME TO stock_transactions_legacy;
      CREATE TABLE stock_transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id INTEGER NOT NULL,
        product_name TEXT NOT NULL,
        type TEXT NOT NULL CHECK (type IN ('IN', 'OUT', 'DAMAGE')),
        quantity INTEGER NOT NULL,
        previous_quantity INTEGER NOT NULL,
        new_quantity INTEGER NOT NULL,
        created_at TEXT NOT NULL,
        damage_reason TEXT,
        damage_note TEXT
      );
      INSERT INTO stock_transactions
        (id, product_id, product_name, type, quantity, previous_quantity, new_quantity, created_at)
      SELECT id, product_id, product_name, type, quantity, previous_quantity, new_quantity, created_at
      FROM stock_transactions_legacy;
      DROP TABLE stock_transactions_legacy;
    `);
    if (previousVersion < DATABASE_VERSION) {
      await database.execAsync(`PRAGMA user_version = ${DATABASE_VERSION};`);
    }
  } else {
    const columns = await database.getAllAsync<{ name: string }>(
      "PRAGMA table_info(stock_transactions)",
    );
    if (!columns.some((column) => column.name === "damage_reason"))
      await database.execAsync(
        "ALTER TABLE stock_transactions ADD COLUMN damage_reason TEXT;",
      );
    if (!columns.some((column) => column.name === "damage_note"))
      await database.execAsync(
        "ALTER TABLE stock_transactions ADD COLUMN damage_note TEXT;",
      );
    if (!columns.some((column) => column.name === "source"))
      await database.execAsync(
        "ALTER TABLE stock_transactions ADD COLUMN source TEXT NOT NULL DEFAULT 'GENERAL';",
      );
    if (!columns.some((column) => column.name === "unit_selling_price_cents"))
      await database.execAsync(
        "ALTER TABLE stock_transactions ADD COLUMN unit_selling_price_cents INTEGER;",
      );
    if (!columns.some((column) => column.name === "unit_purchase_cost_cents"))
      await database.execAsync(
        "ALTER TABLE stock_transactions ADD COLUMN unit_purchase_cost_cents INTEGER;",
      );
    if (!columns.some((column) => column.name === "total_value_cents"))
      await database.execAsync(
        "ALTER TABLE stock_transactions ADD COLUMN total_value_cents INTEGER;",
      );
    if (!columns.some((column) => column.name === "sale_id"))
      await database.execAsync(
        "ALTER TABLE stock_transactions ADD COLUMN sale_id INTEGER;",
      );
  }
  const transactionColumns = await database.getAllAsync<{ name: string }>(
    "PRAGMA table_info(stock_transactions)",
  );
  if (!transactionColumns.some((column) => column.name === "source"))
    await database.execAsync(
      "ALTER TABLE stock_transactions ADD COLUMN source TEXT NOT NULL DEFAULT 'GENERAL';",
    );
  if (!transactionColumns.some((column) => column.name === "unit_selling_price_cents"))
    await database.execAsync(
      "ALTER TABLE stock_transactions ADD COLUMN unit_selling_price_cents INTEGER;",
    );
  if (!transactionColumns.some((column) => column.name === "unit_purchase_cost_cents"))
    await database.execAsync(
      "ALTER TABLE stock_transactions ADD COLUMN unit_purchase_cost_cents INTEGER;",
    );
  if (!transactionColumns.some((column) => column.name === "total_value_cents"))
    await database.execAsync(
      "ALTER TABLE stock_transactions ADD COLUMN total_value_cents INTEGER;",
    );
  if (!transactionColumns.some((column) => column.name === "sale_id"))
    await database.execAsync(
      "ALTER TABLE stock_transactions ADD COLUMN sale_id INTEGER;",
    );

  await database.execAsync(`
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      address TEXT,
      email TEXT,
      created_at TEXT NOT NULL,
      UNIQUE(full_name, phone)
    );
    CREATE TABLE IF NOT EXISTS customer_purchases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
      product_id INTEGER NOT NULL,
      product_name TEXT NOT NULL,
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      unit_selling_price_cents INTEGER NOT NULL CHECK (unit_selling_price_cents >= 0),
      unit_purchase_cost_cents INTEGER,
      total_amount_cents INTEGER NOT NULL CHECK (total_amount_cents >= 0),
      paid_amount_cents INTEGER NOT NULL DEFAULT 0 CHECK (paid_amount_cents >= 0),
      purchase_date TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS customer_payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
      purchase_id INTEGER NOT NULL REFERENCES customer_purchases(id) ON DELETE RESTRICT,
      amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
      paid_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_customer_purchases_customer
      ON customer_purchases(customer_id, purchase_date DESC);
    CREATE INDEX IF NOT EXISTS idx_customer_payments_purchase
      ON customer_payments(purchase_id, paid_at DESC);
  `);

  const result = await database.getFirstAsync<{ count: number }>(
    "SELECT COUNT(*) AS count FROM products",
  );
  if ((result?.count ?? 0) === 0) {
    const timestamp = new Date().toISOString();
    await database.withTransactionAsync(async () => {
      for (const product of mockProducts) {
        await database.runAsync(
          `INSERT INTO products
            (name, category, price, quantity, low_stock_threshold, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          product.name,
          product.category,
          product.price,
          product.quantity,
          product.lowStockThreshold,
          timestamp,
          timestamp,
        );
      }
    });
  }

  return database;
}
