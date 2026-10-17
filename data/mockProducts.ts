import { Product } from "@/types/product";

export const mockProducts: Product[] = [
  {
    id: "1",
    name: "Wireless Mouse",
    category: "Accessories",
    price: 24.99,
    quantity: 28,
    lowStockThreshold: 8,
  },
  {
    id: "2",
    name: "Keyboard",
    category: "Accessories",
    price: 49.99,
    quantity: 14,
    lowStockThreshold: 6,
  },
  {
    id: "3",
    name: "USB Cable",
    category: "Cables",
    price: 9.99,
    quantity: 5,
    lowStockThreshold: 8,
  },
  {
    id: "4",
    name: "Power Bank",
    category: "Electronics",
    price: 39.99,
    quantity: 0,
    lowStockThreshold: 5,
  },
  {
    id: "5",
    name: "Laptop Stand",
    category: "Office",
    price: 59.99,
    quantity: 11,
    lowStockThreshold: 4,
  },
];
