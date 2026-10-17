import { Product, StockTransaction } from "@/types/product";

export type InventoryStats = {
  totalProducts: number;
  totalStock: number;
  lowStock: number;
  outOfStock: number;
};

export type CategorySummary = {
  name: string;
  productCount: number;
  totalUnits: number;
};

export function getInventoryStats(products: Product[]): InventoryStats {
  return products.reduce(
    (stats, product) => ({
      totalProducts: stats.totalProducts + 1,
      totalStock: stats.totalStock + product.quantity,
      lowStock:
        stats.lowStock +
        (product.quantity > 0 && product.quantity <= product.lowStockThreshold
          ? 1
          : 0),
      outOfStock: stats.outOfStock + (product.quantity === 0 ? 1 : 0),
    }),
    { totalProducts: 0, totalStock: 0, lowStock: 0, outOfStock: 0 },
  );
}

export function getCategorySummaries(products: Product[]): CategorySummary[] {
  const summaries = new Map<string, CategorySummary>();
  for (const product of products) {
    const current = summaries.get(product.category) ?? {
      name: product.category,
      productCount: 0,
      totalUnits: 0,
    };
    current.productCount += 1;
    current.totalUnits += product.quantity;
    summaries.set(product.category, current);
  }
  return [...summaries.values()].sort(
    (first, second) => second.productCount - first.productCount,
  );
}

export function getInventoryInsights(
  stats: InventoryStats,
  categories: CategorySummary[],
  transactions: StockTransaction[],
): string[] {
  if (stats.totalProducts === 0) {
    return [];
  }

  const insights = [
    `${stats.lowStock} ${stats.lowStock === 1 ? "product is" : "products are"} currently low in stock.`,
    `${stats.outOfStock} ${stats.outOfStock === 1 ? "product is" : "products are"} out of stock.`,
    `${transactions.length} stock ${transactions.length === 1 ? "transaction was" : "transactions were"} recorded.`,
  ];
  const largestCategory = categories[0];
  if (largestCategory) {
    insights.splice(
      2,
      0,
      `${largestCategory.name} contains the highest number of products.`,
    );
  }
  return insights;
}
