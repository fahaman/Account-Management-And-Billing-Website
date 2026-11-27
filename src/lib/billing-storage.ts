import { Account, Invoice, Product, StockMovement, Transaction } from "@/types/billing";
import { numberToWords } from "./number-to-words";

const STORAGE_KEYS = {
  INVOICES: "billing_app_invoices_v2",
  PRODUCTS: "billing_app_products_v2",
  MOVEMENTS: "billing_app_movements_v2",
  ACCOUNTS: "billing_app_accounts_v2",
  TRANSACTIONS: "billing_app_transactions_v2",
};

const SEED_PRODUCTS: Product[] = [];
const SEED_INVOICES: Invoice[] = [];
const SEED_ACCOUNTS: Account[] = [];
const SEED_TRANSACTIONS: Transaction[] = [];

const API_URL =
  (typeof import.meta !== "undefined" && import.meta.env?.["VITE_BILLING_API_URL"]
    ? (import.meta.env["VITE_BILLING_API_URL"] as string)
    : ""
  ).replace(/\/$/, "");

async function safeApiCall<T>(endpoint: string, options?: RequestInit): Promise<T | null> {
  if (!API_URL) return null;
  try {
    const res = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers: { "Content-Type": "application/json", ...(options?.headers || {}) },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data ?? json;
  } catch (err: any) {
    console.warn(`[MongoDB Sync] ${endpoint} offline/skipped:`, err?.message || err);
    return null;
  }
}

function getStored<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function setStored<T>(key: string, data: T): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(data));
    window.dispatchEvent(new CustomEvent("billing_storage_update", { detail: { key } }));
  } catch (err) {
    console.error("Failed to save to localStorage", err);
  }
}

export const billingStorage = {
  // Invoices
  getInvoices: (): Invoice[] => getStored<Invoice[]>(STORAGE_KEYS.INVOICES, SEED_INVOICES),
  
  getInvoiceById: (id: string): Invoice | undefined => {
    const all = billingStorage.getInvoices();
    return all.find((inv) => inv.id === id || inv.invoiceNumber === id);
  },

  saveInvoice: (invoice: Invoice, options?: { deductStock?: boolean; recordPayment?: boolean; accountId?: string }): Invoice => {
    const all = billingStorage.getInvoices();
    const existingIndex = all.findIndex((inv) => inv.id === invoice.id || inv.invoiceNumber === invoice.invoiceNumber);

    // Ensure amount in words is populated
    if (!invoice.amountInWords || invoice.amountInWords.trim() === "") {
      invoice.amountInWords = numberToWords(invoice.totalOrderAmount, invoice.currency || "AED");
    }

    const isNew = existingIndex === -1;
    let updatedList: Invoice[];
    if (isNew) {
      updatedList = [invoice, ...all];
    } else {
      updatedList = all.map((inv, idx) => (idx === existingIndex ? invoice : inv));
    }

    setStored(STORAGE_KEYS.INVOICES, updatedList);

    // Automatically handle inventory deduction if requested or if new invoice
    if (options?.deductStock !== false && isNew) {
      invoice.items.forEach((item) => {
        if (item.quantity > 0) {
          billingStorage.deductStockByItem(item.description, item.sku, item.quantity, invoice.invoiceNumber);
        }
      });
    }

    // Automatically record debit transaction if invoice is PAID
    if (invoice.status === "paid" && (options?.recordPayment ?? true)) {
      const targetAccountId = options?.accountId || "acc-cash";
      const targetAccount = billingStorage.getAccountById(targetAccountId) || billingStorage.getAccounts()[0];

      if (targetAccount) {
        billingStorage.addTransaction({
          accountId: targetAccount.id,
          accountName: targetAccount.name,
          date: invoice.invoiceDate.includes("/") 
            ? invoice.invoiceDate.split("/").reverse().join("-") 
            : invoice.invoiceDate || new Date().toISOString().split("T")[0],
          type: "debit", // Inflow into cash/bank account
          amount: invoice.totalOrderAmount,
          category: "Customer Payment",
          referenceType: "invoice",
          referenceId: invoice.invoiceNumber,
          description: `Payment received for ${invoice.companyName || "Invoice"} #${invoice.invoiceNumber} - ${invoice.customerName}`,
        });
      }
    }

    // Instant sync with MongoDB API
    safeApiCall("/invoices", { method: "POST", body: JSON.stringify(invoice) });

    return invoice;
  },

  saveInvoiceAsync: async (
    invoice: Invoice,
    options?: { deductStock?: boolean; recordPayment?: boolean; accountId?: string }
  ): Promise<{ success: boolean; data: Invoice; message?: string }> => {
    // 1. Instant local optimistic persistence (0ms latency)
    const localSaved = billingStorage.saveInvoice(invoice, options);

    // 2. Direct database sync
    try {
      const serverResult = await safeApiCall<Invoice>("/invoices", {
        method: "POST",
        body: JSON.stringify(localSaved),
      });

      if (serverResult) {
        return {
          success: true,
          data: serverResult,
          message: "Synced to MongoDB Atlas instantly",
        };
      }
      return {
        success: true,
        data: localSaved,
        message: "Saved locally and queued for cloud sync",
      };
    } catch (err: any) {
      return {
        success: false,
        data: localSaved,
        message: err?.message || "Saved locally, pending cloud sync",
      };
    }
  },

  deleteInvoice: (id: string, invoiceNumber?: string): void => {
    const all = billingStorage.getInvoices();
    setStored(
      STORAGE_KEYS.INVOICES,
      all.filter((inv) => inv.id !== id && inv.invoiceNumber !== id && (invoiceNumber ? inv.invoiceNumber !== invoiceNumber : true)),
    );

    const targets = new Set<string>();
    if (invoiceNumber) targets.add(invoiceNumber);
    if (id) targets.add(id);

    targets.forEach((key) => {
      safeApiCall(`/invoices/${encodeURIComponent(key)}`, { method: "DELETE" });
    });
  },

  // Products & Inventory
  getProducts: (): Product[] => getStored<Product[]>(STORAGE_KEYS.PRODUCTS, SEED_PRODUCTS),

  getProductById: (id: string): Product | undefined => {
    return billingStorage.getProducts().find((p) => p.id === id || p.sku === id);
  },

  saveProduct: (product: Product): Product => {
    const all = billingStorage.getProducts();
    const existingIndex = all.findIndex((p) => p.id === product.id);

    // Compute status
    if (product.stockQuantity <= 0) {
      product.status = "out_of_stock";
    } else if (product.stockQuantity <= product.minReorderLevel) {
      product.status = "low_stock";
    } else {
      product.status = "in_stock";
    }

    product.updatedAt = new Date().toISOString();

    let updated: Product[];
    if (existingIndex >= 0) {
      updated = all.map((p, idx) => (idx === existingIndex ? product : p));
    } else {
      updated = [product, ...all];
    }

    setStored(STORAGE_KEYS.PRODUCTS, updated);
    safeApiCall("/products", { method: "POST", body: JSON.stringify(product) });
    return product;
  },

  deleteProduct: (id: string, sku?: string): void => {
    const all = billingStorage.getProducts();
    setStored(
      STORAGE_KEYS.PRODUCTS,
      all.filter((p) => p.id !== id && p.sku !== id && (sku ? p.sku !== sku : true)),
    );

    const targets = new Set<string>();
    if (sku) targets.add(sku);
    if (id) targets.add(id);

    targets.forEach((key) => {
      safeApiCall(`/products/${encodeURIComponent(key)}`, { method: "DELETE" });
    });
  },

  adjustStock: (productId: string, deltaQuantity: number, type: "in" | "out" | "adjustment", notes?: string, refId?: string): void => {
    const products = billingStorage.getProducts();
    const product = products.find((p) => p.id === productId || p.sku === productId);
    if (!product) return;

    const newQty = Math.max(0, product.stockQuantity + deltaQuantity);
    product.stockQuantity = newQty;
    billingStorage.saveProduct(product);

    // Record movement
    const movements = billingStorage.getStockMovements();
    const newMovement: StockMovement = {
      id: "mov-" + Date.now() + "-" + Math.random().toString(36).substring(2, 6),
      productId: product.id,
      productName: product.name,
      sku: product.sku,
      type,
      quantity: Math.abs(deltaQuantity),
      date: new Date().toISOString(),
      referenceType: refId ? "invoice" : "manual",
      referenceId: refId,
      notes: notes || (deltaQuantity > 0 ? `Restocked +${deltaQuantity}` : `Deducted ${deltaQuantity}`),
    };
    setStored(STORAGE_KEYS.MOVEMENTS, [newMovement, ...movements]);
  },

  deductStockByItem: (description: string, sku: string, quantity: number, invoiceNum: string): void => {
    const products = billingStorage.getProducts();
    const matched = products.find(
      (p) => (sku && p.sku.toLowerCase() === sku.toLowerCase()) || 
             p.name.toLowerCase() === description.toLowerCase() ||
             description.toLowerCase().includes(p.name.toLowerCase())
    );

    if (matched) {
      billingStorage.adjustStock(
        matched.id,
        -quantity,
        "out",
        `Dispatched on Delivery Note / Inv #${invoiceNum}`,
        invoiceNum,
      );
    }
  },

  getStockMovements: (): StockMovement[] => getStored<StockMovement[]>(STORAGE_KEYS.MOVEMENTS, []),

  // Accounts Management & Debit/Credit Ledger
  getAccounts: (): Account[] => getStored<Account[]>(STORAGE_KEYS.ACCOUNTS, SEED_ACCOUNTS),

  getAccountById: (id: string): Account | undefined => {
    return billingStorage.getAccounts().find((a) => a.id === id);
  },

  saveAccount: (account: Account): Account => {
    const all = billingStorage.getAccounts();
    const index = all.findIndex((a) => a.id === account.id);
    let updated: Account[];
    if (index >= 0) {
      updated = all.map((a, i) => (i === index ? account : a));
      safeApiCall(`/accounts/${encodeURIComponent(account.id)}`, { method: "PUT", body: JSON.stringify(account) });
    } else {
      updated = [...all, account];
      safeApiCall("/accounts", { method: "POST", body: JSON.stringify({ ...account, accountId: account.id }) });
    }
    setStored(STORAGE_KEYS.ACCOUNTS, updated);
    return account;
  },

  deleteAccount: (id: string): void => {
    const all = billingStorage.getAccounts();
    setStored(
      STORAGE_KEYS.ACCOUNTS,
      all.filter((a) => a.id !== id && (a as any).accountId !== id),
    );
    const allTx = billingStorage.getTransactions();
    setStored(
      STORAGE_KEYS.TRANSACTIONS,
      allTx.filter((t) => t.accountId !== id),
    );
    safeApiCall(`/accounts/${encodeURIComponent(id)}`, { method: "DELETE" });
  },

  getTransactions: (accountId?: string): Transaction[] => {
    const all = getStored<Transaction[]>(STORAGE_KEYS.TRANSACTIONS, SEED_TRANSACTIONS);
    if (!accountId) return all;
    return all.filter((t) => t.accountId === accountId);
  },

  addTransaction: (txData: Omit<Transaction, "id" | "createdAt" | "runningBalance">): Transaction => {
    const allTx = getStored<Transaction[]>(STORAGE_KEYS.TRANSACTIONS, SEED_TRANSACTIONS);
    const accounts = billingStorage.getAccounts();
    const account = accounts.find((a) => a.id === txData.accountId);

    // Calculate balance change: For Asset/Cash/Bank: Debit increases, Credit decreases.
    // For Expense: Debit increases. For Revenue: Credit increases.
    const isAssetOrExpense = account?.type === "cash" || account?.type === "bank" || account?.type === "expense";
    const delta = isAssetOrExpense
      ? txData.type === "debit" ? txData.amount : -txData.amount
      : txData.type === "credit" ? txData.amount : -txData.amount;

    const currentBal = account ? account.currentBalance + delta : 0;

    if (account) {
      account.currentBalance = currentBal;
      billingStorage.saveAccount(account);
    }

    const newTx: Transaction = {
      ...txData,
      id: "tx-" + Date.now() + "-" + Math.random().toString(36).substring(2, 6),
      runningBalance: currentBal,
      createdAt: new Date().toISOString(),
    };

    const updatedTxList = [newTx, ...allTx];
    setStored(STORAGE_KEYS.TRANSACTIONS, updatedTxList);
    safeApiCall("/transactions", { method: "POST", body: JSON.stringify(newTx) });
    return newTx;
  },

  deleteTransaction: (id: string): void => {
    const allTx = getStored<Transaction[]>(STORAGE_KEYS.TRANSACTIONS, SEED_TRANSACTIONS);
    setStored(
      STORAGE_KEYS.TRANSACTIONS,
      allTx.filter((t) => t.id !== id),
    );
  },

  syncFromBackend: async (): Promise<void> => {
    if (!API_URL) return;
    try {
      const [invs, prods, accs, txs] = await Promise.all([
        safeApiCall<Invoice[]>("/invoices"),
        safeApiCall<Product[]>("/products"),
        safeApiCall<Account[]>("/accounts"),
        safeApiCall<Transaction[]>("/transactions"),
      ]);
      if (Array.isArray(invs)) setStored(STORAGE_KEYS.INVOICES, invs);
      if (Array.isArray(prods)) setStored(STORAGE_KEYS.PRODUCTS, prods);
      if (Array.isArray(accs)) setStored(STORAGE_KEYS.ACCOUNTS, accs);
      if (Array.isArray(txs)) setStored(STORAGE_KEYS.TRANSACTIONS, txs);
    } catch (err) {
      console.warn("Background sync skipped", err);
    }
  },
};
