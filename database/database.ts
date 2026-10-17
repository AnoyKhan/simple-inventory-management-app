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
      type TEXT NOT NULL CHECK (type IN ('IN', 'OUT')),
      quantity INTEGER NOT NULL,
      previous_quantity INTEGER NOT NULL,
      new_quantity INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );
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
