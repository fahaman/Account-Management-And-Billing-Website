import { describe, it, expect } from "vitest";
import { numberToWords } from "@/lib/number-to-words";
import { billingStorage } from "@/lib/billing-storage";
import { Invoice, Product, Account } from "@/types/billing";

describe("Number to Words Converter", () => {
  it("converts 61500 to 'SIXTY ONE THOUSAND FIVE HUNDRED AED ONLY' matching the delivery slip", () => {
    const result = numberToWords(61500, "AED");
    expect(result).toBe("SIXTY ONE THOUSAND FIVE HUNDRED AED ONLY");
  });

  it("handles 0 amount", () => {
    expect(numberToWords(0, "AED")).toBe("ZERO AED ONLY");
  });

  it("handles large amounts with thousands and millions", () => {
    const result = numberToWords(1250000, "AED");
    expect(result).toBe("ONE MILLION TWO HUNDRED FIFTY THOUSAND AED ONLY");
  });
});

describe("Billing Storage & Accounting Ledger", () => {
  it("creates and retrieves real products and invoices without dummy data", () => {
    const testProd: Product = {
      id: "prod-test-1",
      sku: "TEST-SKU-001",
      name: "Test Real Item",
      category: "Electronics",
      unit: "pcs",
      costPrice: 100,
      sellingPrice: 150,
      stockQuantity: 20,
      minReorderLevel: 5,
      status: "in_stock",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    billingStorage.saveProduct(testProd);
    const fetched = billingStorage.getProductById(testProd.id);
    expect(fetched).toBeDefined();
    expect(fetched?.name).toBe("Test Real Item");
    expect(fetched?.sellingPrice).toBe(150);

    const testInv: Invoice = {
      id: "inv-test-1",
      invoiceNumber: "INV-9999",
      invoiceDate: "27/11/2026",
      type: "delivery_note",
      companyName: "TECH BAY",
      companyAddress: "DUBAI",
      companyCountry: "UAE",
      companyPhone: "+9715000000",
      customerName: "Real Customer",
      shipToName: "Real Customer",
      customerId: "CUST-1",
      poNumber: "PO-1",
      salesRepName: "Rep",
      customerContact: "+9715000000",
      shippingMethod: "AIR BORNE",
      paymentTerms: "PAID",
      status: "paid",
      items: [{ id: "it-1", sku: "TEST-SKU-001", description: "Test Real Item", quantity: 2, unitPrice: 150, amount: 300 }],
      subtotal: 300,
      insuranceCoverage: 0,
      freight: 0,
      totalOrderAmount: 300,
      amountInWords: "THREE HUNDRED AED ONLY",
      currency: "AED",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    billingStorage.saveInvoice(testInv, { deductStock: false, recordPayment: false });
    const fetchedInv = billingStorage.getInvoiceById(testInv.id);
    expect(fetchedInv).toBeDefined();
    expect(fetchedInv?.totalOrderAmount).toBe(300);
  });

  it("adjusts stock correctly when manual adjustment occurs", () => {
    const prod: Product = {
      id: "prod-adjust-1",
      sku: "ADJ-001",
      name: "Stock Adjustment Item",
      category: "General",
      unit: "pcs",
      costPrice: 50,
      sellingPrice: 80,
      stockQuantity: 10,
      minReorderLevel: 2,
      status: "in_stock",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    billingStorage.saveProduct(prod);

    billingStorage.adjustStock(prod.id, 5, "in", "Test Restock");
    const updated = billingStorage.getProductById(prod.id);
    expect(updated?.stockQuantity).toBe(15);

    billingStorage.adjustStock(prod.id, -3, "out", "Test Dispatch");
    const afterOut = billingStorage.getProductById(prod.id);
    expect(afterOut?.stockQuantity).toBe(12);
  });

  it("creates custom accounts, records debit/credit entries and maintains balances", () => {
    const testAccount: Account = {
      id: "acc-real-bank",
      name: "My Real Bank Account",
      type: "bank",
      bankName: "Emirates NBD",
      accountNumber: "AE000011112222",
      currency: "AED",
      openingBalance: 10000,
      currentBalance: 10000,
      createdAt: new Date().toISOString(),
    };
    billingStorage.saveAccount(testAccount);

    // Post a debit entry (+5000 AED)
    billingStorage.addTransaction({
      accountId: testAccount.id,
      accountName: testAccount.name,
      date: "2026-11-27",
      type: "debit",
      amount: 5000,
      category: "Customer Payment",
      description: "Payment Received",
    });

    const updatedAcc = billingStorage.getAccountById(testAccount.id);
    expect(updatedAcc?.currentBalance).toBe(15000);

    // Post a credit entry (-2000 AED)
    billingStorage.addTransaction({
      accountId: testAccount.id,
      accountName: testAccount.name,
      date: "2026-11-27",
      type: "credit",
      amount: 2000,
      category: "Air Freight",
      description: "Freight Expense Payment",
    });

    const afterCreditAcc = billingStorage.getAccountById(testAccount.id);
    expect(afterCreditAcc?.currentBalance).toBe(13000);
  });
});
