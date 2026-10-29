import * as SQLite from "expo-sqlite";

import { mockProducts } from "@/data/mockProducts";

const DATABASE_NAME = "inventory.db";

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

  await database.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      price REAL NOT NULL,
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
  }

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
