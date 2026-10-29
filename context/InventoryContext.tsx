import {
    createContext,
    PropsWithChildren,
    useContext,
    useEffect,
    useMemo,
    useState,
} from "react";

import { initializeDatabase } from "@/database/database";
import {
    adjustStockAndCreateTransaction,
    createProduct,
    deleteProduct,
    getAllTransactions,
    getMonthlyBestSellers,
    MonthlyBestSeller,
    recordDamage,
    getProducts,
    updateProduct,
} from "@/database/productRepository";
import {
    Product,
    ProductInput,
    StockStatus,
    StockTransaction,
    DamageReason,
} from "@/types/product";

type InventoryContextValue = {
  products: Product[];
  transactions: StockTransaction[];
  loading: boolean;
  error: string | null;
  addProduct: (input: ProductInput) => Promise<Product>;
  updateProduct: (id: string, input: ProductInput) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  adjustStock: (id: string, amount: number) => Promise<void>;
  recordDamage: (id: string, quantity: number, reason: DamageReason, note?: string) => Promise<void>;
  getMonthlyBestSellers: (start: string, end: string) => Promise<MonthlyBestSeller[]>;
  refreshProducts: () => Promise<void>;
  getProduct: (id: string) => Product | undefined;
  getTransactionsForProduct: (id: string) => StockTransaction[];
  getStockStatus: (product: Product) => StockStatus;
};

const InventoryContext = createContext<InventoryContextValue | undefined>(
  undefined,
);

export function InventoryProvider({ children }: PropsWithChildren) {
  const [products, setProducts] = useState<Product[]>([]);
  const [transactions, setTransactions] = useState<StockTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshProducts = async () => {
    setLoading(true);
    try {
      await initializeDatabase();
      const [loadedProducts, loadedTransactions] = await Promise.all([
        getProducts(),
        getAllTransactions(),
      ]);
      setProducts(loadedProducts);
      setTransactions(loadedTransactions);
      setError(null);
    } catch (cause) {
      console.error("Unable to load inventory", cause);
      setError("Unable to load inventory.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refreshProducts();
  }, []);

  const value = useMemo<InventoryContextValue>(
    () => ({
      products,
      transactions,
      loading,
      error,
      addProduct: async (input) => {
        const product = await createProduct(input);
        setProducts((current) => [product, ...current]);
        return product;
      },
      updateProduct: async (id, input) => {
        const updatedProduct = await updateProduct(id, input);
        setProducts((current) =>
          current.map((product) =>
            product.id === id ? updatedProduct : product,
          ),
        );
      },
      deleteProduct: async (id) => {
        await deleteProduct(id);
        setProducts((current) =>
          current.filter((product) => product.id !== id),
        );
      },
      adjustStock: async (id, amount) => {
        const product = products.find((item) => item.id === id);
        if (!product) {
          throw new Error("Product not found.");
        }
        const adjustment = await adjustStockAndCreateTransaction(id, amount);
        setProducts((current) =>
          current.map((item) => (item.id === id ? adjustment.product : item)),
        );
        setTransactions((current) => [adjustment.transaction, ...current]);
      },
      recordDamage: async (id, quantity, reason, note) => {
        const adjustment = await recordDamage(id, quantity, reason, note);
        setProducts((current) =>
          current.map((item) => (item.id === id ? adjustment.product : item)),
        );
        setTransactions((current) => [adjustment.transaction, ...current]);
      },
      getMonthlyBestSellers,
      refreshProducts,
      getProduct: (id) => products.find((product) => product.id === id),
      getTransactionsForProduct: (id) =>
        transactions.filter((transaction) => transaction.productId === id),
      getStockStatus: (product) =>
        product.quantity === 0
          ? "Out of Stock"
          : product.quantity <= product.lowStockThreshold
            ? "Low Stock"
            : "In Stock",
    }),
    [error, loading, products, transactions],
  );

  return (
    <InventoryContext.Provider value={value}>
      {children}
    </InventoryContext.Provider>
  );
}

export function useInventory() {
  const context = useContext(InventoryContext);
  if (!context)
    throw new Error("useInventory must be used inside InventoryProvider");
  return context;
}
