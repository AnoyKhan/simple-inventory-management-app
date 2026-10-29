export type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  quantity: number;
  lowStockThreshold: number;
};

export type ProductInput = Omit<Product, "id">;

export type StockStatus = "In Stock" | "Low Stock" | "Out of Stock";

export type StockTransactionType = "IN" | "OUT" | "DAMAGE";
export type DamageReason = "BROKEN" | "EXPIRED" | "OTHER";

export type StockTransaction = {
  id: string;
  productId: string;
  productName: string;
  type: StockTransactionType;
  quantity: number;
  previousQuantity: number;
  newQuantity: number;
  createdAt: string;
  damageReason?: DamageReason;
  damageNote?: string;
};
