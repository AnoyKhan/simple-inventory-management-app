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
    getMonthlyFinancialSummary,
    MonthlyBestSeller,
    MonthlyFinancialSummary,
    getMonthlyRevenueTrend,
    MonthlyRevenuePoint,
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
import {
  Customer,
  CustomerInput,
  CustomerPayment,
  CustomerPurchase,
  CustomerSummary,
} from "@/types/customer";
import {
  createCustomer,
  createCustomerSale,
  deleteCustomer,
  getCustomerPayments,
  getCustomerPurchases,
  getCustomers,
  recordCustomerPayment,
  updateCustomer,
} from "@/database/customerRepository";

type InventoryContextValue = {
  products: Product[];
  transactions: StockTransaction[];
  customers: CustomerSummary[];
  loading: boolean;
  error: string | null;
  addProduct: (input: ProductInput) => Promise<Product>;
  updateProduct: (id: string, input: ProductInput) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  adjustStock: (id: string, amount: number) => Promise<void>;
  recordDamage: (id: string, quantity: number, reason: DamageReason, note?: string) => Promise<void>;
  getMonthlyBestSellers: (start: string, end: string) => Promise<MonthlyBestSeller[]>;
  getMonthlyFinancialSummary: (
    start: string,
    end: string,
  ) => Promise<MonthlyFinancialSummary>;
  getMonthlyRevenueTrend: (endMonth: string) => Promise<MonthlyRevenuePoint[]>;
  financialRevision: number;
  salesRevision: number;
  refreshProducts: () => Promise<void>;
  getProduct: (id: string) => Product | undefined;
  getTransactionsForProduct: (id: string) => StockTransaction[];
  getStockStatus: (product: Product) => StockStatus;
  addCustomer: (input: CustomerInput) => Promise<Customer>;
  updateCustomer: (id: string, input: CustomerInput) => Promise<void>;
  deleteCustomer: (id: string) => Promise<void>;
  getCustomerPurchases: (id: string) => Promise<CustomerPurchase[]>;
  getCustomerPayments: (id: string) => Promise<CustomerPayment[]>;
  createCustomerSale: (input: {
    customerId: string;
    productId: string;
    quantity: number;
    unitSellingPriceCents: number;
    paidAmountCents: number;
  }) => Promise<CustomerPurchase>;
  recordCustomerPayment: (
    customerId: string,
    purchaseId: string,
    amountCents: number,
  ) => Promise<CustomerPurchase>;
};

const InventoryContext = createContext<InventoryContextValue | undefined>(
  undefined,
);

export function InventoryProvider({ children }: PropsWithChildren) {
  const [products, setProducts] = useState<Product[]>([]);
  const [transactions, setTransactions] = useState<StockTransaction[]>([]);
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [financialRevision, setFinancialRevision] = useState(0);
  const [salesRevision, setSalesRevision] = useState(0);

  const refreshProducts = async (showLoading = true) => {
    if (showLoading) setLoading(true);
    try {
      await initializeDatabase();
      const [loadedProducts, loadedTransactions, loadedCustomers] = await Promise.all([
        getProducts(),
        getAllTransactions(),
        getCustomers(),
      ]);
      setProducts(loadedProducts);
      setTransactions(loadedTransactions);
      setCustomers(loadedCustomers);
      setError(null);
    } catch (cause) {
      console.error("Unable to load inventory", cause);
      setError("Unable to load inventory.");
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  useEffect(() => {
    void refreshProducts();
  }, []);

  const value = useMemo<InventoryContextValue>(
    () => ({
      products,
      transactions,
      customers,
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
      addCustomer: async (input) => {
        const customer = await createCustomer(input);
        setCustomers((current) =>
          [...current, { ...customer, outstandingDueCents: 0 }].sort((a, b) =>
            a.fullName.localeCompare(b.fullName),
          ),
        );
        return customer;
      },
      updateCustomer: async (id, input) => {
        const customer = await updateCustomer(id, input);
        setCustomers((current) =>
          current.map((item) =>
            item.id === id
              ? { ...customer, outstandingDueCents: item.outstandingDueCents }
              : item,
          ),
        );
      },
      deleteCustomer: async (id) => {
        await deleteCustomer(id);
        setCustomers((current) => current.filter((item) => item.id !== id));
      },
      getCustomerPurchases,
      getCustomerPayments,
      createCustomerSale: async (input) => {
        const purchase = await createCustomerSale(input);
        setFinancialRevision((current) => current + 1);
        setSalesRevision((current) => current + 1);
        await refreshProducts(false);
        return purchase;
      },
      recordCustomerPayment: async (customerId, purchaseId, amountCents) => {
        const purchase = await recordCustomerPayment(
          customerId,
          purchaseId,
          amountCents,
        );
        setFinancialRevision((current) => current + 1);
        await refreshProducts(false);
        return purchase;
      },
      getMonthlyBestSellers,
      getMonthlyFinancialSummary,
      getMonthlyRevenueTrend,
      financialRevision,
      salesRevision,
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
    [customers, error, financialRevision, loading, products, salesRevision, transactions],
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
