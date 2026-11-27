export interface InvoiceItem {
  id: string;
  sku: string;
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  invoiceDate: string; // YYYY-MM-DD or DD/MM/YYYY
  type: 'delivery_note' | 'tax_invoice' | 'proforma';
  
  // Sender / Business
  companyName: string;
  companyTagline?: string;
  companyAddress: string;
  companyCountry: string;
  companyPhone: string;
  companyEmail?: string;
  companyTrn?: string;

  // Recipient / Customer
  customerName: string;
  customerAddress?: string;
  shipToName: string;
  shipToAddress?: string;
  customerId: string;
  poNumber: string;
  salesRepName: string;
  customerContact: string;
  shippingMethod: string;
  paymentTerms: string; // e.g. "PAID", "CREDIT 30 DAYS", "DUE ON RECEIPT"
  status: 'draft' | 'paid' | 'pending' | 'delivered';

  // Items
  items: InvoiceItem[];

  // Totals
  subtotal: number;
  insuranceCoverage: number;
  freight: number;
  totalOrderAmount: number;
  amountInWords: string;
  currency: string; // "AED", "USD", "INR", etc.

  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  description?: string;
  category: string;
  unit: string; // "pcs", "box", "unit", etc.
  costPrice: number;
  sellingPrice: number;
  stockQuantity: number;
  minReorderLevel: number;
  status: 'in_stock' | 'low_stock' | 'out_of_stock';
  createdAt: string;
  updatedAt: string;
}

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  type: 'in' | 'out' | 'adjustment';
  quantity: number;
  date: string;
  referenceType?: 'invoice' | 'purchase' | 'manual' | 'damage';
  referenceId?: string;
  notes?: string;
}

export type AccountType = 'cash' | 'bank' | 'customer' | 'supplier' | 'revenue' | 'expense';

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  accountNumber?: string;
  bankName?: string;
  currency: string;
  openingBalance: number;
  currentBalance: number;
  description?: string;
  createdAt: string;
}

export interface Transaction {
  id: string;
  date: string;
  accountId: string;
  accountName: string;
  type: 'debit' | 'credit'; // Debit (inflow/increase in asset or expense) vs Credit (outflow/decrease)
  amount: number;
  category: string; // "Sales", "Customer Payment", "Freight", "Supplier Payment", "Operating Expense", etc.
  referenceType?: 'invoice' | 'manual' | 'transfer' | 'refund';
  referenceId?: string;
  description: string;
  runningBalance?: number;
  createdAt: string;
}
