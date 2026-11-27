import React, { useState, useEffect } from "react";
import { Invoice, InvoiceItem, Product } from "@/types/billing";
import { billingStorage } from "@/lib/billing-storage";
import { numberToWords } from "@/lib/number-to-words";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, Save, Eye, EyeOff, Sparkles, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { DeliveryNoteInvoice } from "./delivery-note-invoice";

interface InvoiceEditorProps {
  initialInvoice?: Invoice;
  onSaved?: (savedInvoice: Invoice) => void;
  onCancel?: () => void;
}

export function InvoiceEditor({ initialInvoice, onSaved, onCancel }: InvoiceEditorProps) {
  const products = billingStorage.getProducts();
  const accounts = billingStorage.getAccounts();

  const [invoice, setInvoice] = useState<Invoice>(() => {
    if (initialInvoice) return { ...initialInvoice };
    const date = new Date();
    const formattedDate = `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}/${date.getFullYear()}`;
    const randomInvNum = String(Math.floor(100000 + Math.random() * 900000));

    return {
      id: "inv-" + Date.now(),
      invoiceNumber: randomInvNum,
      invoiceDate: formattedDate,
      type: "delivery_note",
      companyName: "TECH BAY",
      companyTagline: "ELECTRONICS",
      companyAddress: "GARGASH CENTER, DEIRA DUBAI",
      companyCountry: "UNITED ARAB EMIRATES",
      companyPhone: "+971567852357",
      customerName: "",
      customerAddress: "",
      shipToName: "",
      shipToAddress: "",
      customerId: "",
      poNumber: "",
      salesRepName: "",
      customerContact: "",
      shippingMethod: "AIR BORNE",
      paymentTerms: "PAID",
      status: "paid",
      items: [
        {
          id: "item-1",
          sku: "",
          description: "",
          quantity: 1,
          unitPrice: 0,
          amount: 0,
        },
      ],
      subtotal: 0,
      insuranceCoverage: 0,
      freight: 0,
      totalOrderAmount: 0,
      amountInWords: "ZERO AED ONLY",
      currency: "AED",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  });

  const [selectedAccountId, setSelectedAccountId] = useState(accounts[0]?.id || "");
  const [showLivePreview, setShowLivePreview] = useState(true);

  // Recalculate totals and amount in words whenever items or extra fees change
  const recalculate = (
    items: InvoiceItem[],
    insurance: number,
    freight: number,
    currency: string
  ) => {
    const subtotal = items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    const total = subtotal + (Number(insurance) || 0) + (Number(freight) || 0);
    const words = numberToWords(total, currency || "AED");

    return { subtotal, total, words };
  };

  const handleItemChange = (index: number, field: keyof InvoiceItem, value: any) => {
    const updatedItems = [...invoice.items];
    const item = { ...updatedItems[index], [field]: value };

    if (field === "quantity" || field === "unitPrice") {
      const q = field === "quantity" ? Number(value) || 0 : item.quantity;
      const p = field === "unitPrice" ? Number(value) || 0 : item.unitPrice;
      item.amount = q * p;
    }

    updatedItems[index] = item;
    const { subtotal, total, words } = recalculate(
      updatedItems,
      invoice.insuranceCoverage,
      invoice.freight,
      invoice.currency
    );

    setInvoice((prev) => ({
      ...prev,
      items: updatedItems,
      subtotal,
      totalOrderAmount: total,
      amountInWords: words,
    }));
  };

  const handleSelectProduct = (index: number, productId: string) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;

    const updatedItems = [...invoice.items];
    const qty = updatedItems[index].quantity || 1;
    updatedItems[index] = {
      ...updatedItems[index],
      sku: prod.sku,
      description: prod.name,
      unitPrice: prod.sellingPrice,
      amount: qty * prod.sellingPrice,
    };

    const { subtotal, total, words } = recalculate(
      updatedItems,
      invoice.insuranceCoverage,
      invoice.freight,
      invoice.currency
    );

    setInvoice((prev) => ({
      ...prev,
      items: updatedItems,
      subtotal,
      totalOrderAmount: total,
      amountInWords: words,
    }));
  };

  const handleAddItem = () => {
    const newItem: InvoiceItem = {
      id: "item-" + Date.now(),
      sku: "",
      description: "",
      quantity: 1,
      unitPrice: 0,
      amount: 0,
    };
    const updated = [...invoice.items, newItem];
    setInvoice((prev) => ({
      ...prev,
      items: updated,
    }));
  };

  const handleRemoveItem = (index: number) => {
    if (invoice.items.length <= 1) {
      toast.warning("Invoice must contain at least 1 item");
      return;
    }
    const updated = invoice.items.filter((_, idx) => idx !== index);
    const { subtotal, total, words } = recalculate(
      updated,
      invoice.insuranceCoverage,
      invoice.freight,
      invoice.currency
    );

    setInvoice((prev) => ({
      ...prev,
      items: updated,
      subtotal,
      totalOrderAmount: total,
      amountInWords: words,
    }));
  };

  const handleFeesChange = (insurance: number, freight: number) => {
    const { subtotal, total, words } = recalculate(
      invoice.items,
      insurance,
      freight,
      invoice.currency
    );

    setInvoice((prev) => ({
      ...prev,
      insuranceCoverage: insurance,
      freight,
      subtotal,
      totalOrderAmount: total,
      amountInWords: words,
    }));
  };

  const handleSave = async () => {
    if (!invoice.invoiceNumber.trim()) {
      toast.error("Please enter an Invoice Number");
      return;
    }
    if (!invoice.customerName.trim()) {
      toast.error("Please enter Customer Name (TO)");
      return;
    }

    try {
      const res = await billingStorage.saveInvoiceAsync(invoice, {
        deductStock: true,
        recordPayment: invoice.status === "paid",
        accountId: selectedAccountId,
      });

      toast.success(
        `Invoice #${res.data.invoiceNumber} saved! Database & Inventory updated instantly.`,
        { icon: <CheckCircle2 className="text-emerald-500 h-5 w-5" /> }
      );

      if (onSaved) onSaved(res.data);
    } catch (err: any) {
      toast.error("Failed to save invoice: " + (err?.message || "Unknown error"));
    }
  };

  return (
    <div className="invoice-editor-root">
      {/* Top Header Controls */}
      <div className="editor-top-bar">
        <div>
          <h2 className="text-xl font-bold tracking-tight">
            {initialInvoice ? `Edit Delivery Invoice #${invoice.invoiceNumber}` : "New Delivery Invoice"}
          </h2>
          <p className="text-sm text-muted-foreground">
            Customizable delivery note layout matching Tech Bay voucher format.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowLivePreview(!showLivePreview)}
          >
            {showLivePreview ? <EyeOff className="mr-2 h-4 w-4" /> : <Eye className="mr-2 h-4 w-4" />}
            {showLivePreview ? "Hide Preview" : "Show Preview"}
          </Button>
          {onCancel && (
            <Button variant="ghost" size="sm" onClick={onCancel}>
              Cancel
            </Button>
          )}
          <Button size="sm" onClick={handleSave} className="bg-primary hover:bg-primary/90">
            <Save className="mr-2 h-4 w-4" />
            Save & Record
          </Button>
        </div>
      </div>

      <div className={`editor-split-grid ${showLivePreview ? "has-preview" : "full-width"}`}>
        {/* Left / Form Controls Panel */}
        <div className="editor-form-scroll-pane">
          {/* Company Details */}
          <div className="form-card-section">
            <h3 className="section-title">1. Company / Sender Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <Label>Company Name</Label>
                <Input
                  value={invoice.companyName}
                  onChange={(e) => setInvoice({ ...invoice, companyName: e.target.value })}
                  placeholder="e.g. TECH BAY"
                />
              </div>
              <div>
                <Label>Tagline / Industry</Label>
                <Input
                  value={invoice.companyTagline || ""}
                  onChange={(e) => setInvoice({ ...invoice, companyTagline: e.target.value })}
                  placeholder="e.g. ELECTRONICS"
                />
              </div>
              <div>
                <Label>Address</Label>
                <Input
                  value={invoice.companyAddress}
                  onChange={(e) => setInvoice({ ...invoice, companyAddress: e.target.value })}
                  placeholder="e.g. GARGASH CENTER, DEIRA DUBAI"
                />
              </div>
              <div>
                <Label>Country / State</Label>
                <Input
                  value={invoice.companyCountry}
                  onChange={(e) => setInvoice({ ...invoice, companyCountry: e.target.value })}
                  placeholder="e.g. UNITED ARAB EMIRATES"
                />
              </div>
              <div>
                <Label>Mobile / Telephone</Label>
                <Input
                  value={invoice.companyPhone}
                  onChange={(e) => setInvoice({ ...invoice, companyPhone: e.target.value })}
                  placeholder="e.g. +971567852357"
                />
              </div>
              <div>
                <Label>Currency</Label>
                <select
                  className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs"
                  value={invoice.currency}
                  onChange={(e) => {
                    const curr = e.target.value;
                    const { subtotal, total, words } = recalculate(
                      invoice.items,
                      invoice.insuranceCoverage,
                      invoice.freight,
                      curr
                    );
                    setInvoice({
                      ...invoice,
                      currency: curr,
                      subtotal,
                      totalOrderAmount: total,
                      amountInWords: words,
                    });
                  }}
                >
                  <option value="AED">AED (United Arab Emirates Dirham)</option>
                  <option value="USD">USD (US Dollar)</option>
                  <option value="INR">INR (Indian Rupee)</option>
                  <option value="EUR">EUR (Euro)</option>
                  <option value="SAR">SAR (Saudi Riyal)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Invoice Meta & Customer Section */}
          <div className="form-card-section">
            <h3 className="section-title">2. Customer & Delivery Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <Label>Invoice Number</Label>
                <Input
                  value={invoice.invoiceNumber}
                  onChange={(e) => setInvoice({ ...invoice, invoiceNumber: e.target.value })}
                  placeholder="178318"
                />
              </div>
              <div>
                <Label>Invoice Date</Label>
                <Input
                  value={invoice.invoiceDate}
                  onChange={(e) => setInvoice({ ...invoice, invoiceDate: e.target.value })}
                  placeholder="25/11/2026"
                />
              </div>
              <div>
                <Label>TO (Customer Name)</Label>
                <Input
                  value={invoice.customerName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setInvoice({
                      ...invoice,
                      customerName: val,
                      shipToName: invoice.shipToName === invoice.customerName ? val : invoice.shipToName,
                      customerId: invoice.customerId === invoice.customerName ? val : invoice.customerId,
                    });
                  }}
                  placeholder="e.g. MOHAMMED FAHAMAN"
                />
              </div>
              <div>
                <Label>Ship To (Recipient)</Label>
                <Input
                  value={invoice.shipToName}
                  onChange={(e) => setInvoice({ ...invoice, shipToName: e.target.value })}
                  placeholder="e.g. MOHAMMED FAHAMAN"
                />
              </div>
              <div>
                <Label>CUSTOMER ID</Label>
                <Input
                  value={invoice.customerId}
                  onChange={(e) => setInvoice({ ...invoice, customerId: e.target.value })}
                  placeholder="Customer ID or Name"
                />
              </div>
              <div>
                <Label>PO NUMBER</Label>
                <Input
                  value={invoice.poNumber}
                  onChange={(e) => setInvoice({ ...invoice, poNumber: e.target.value })}
                  placeholder="Purchase Order Number"
                />
              </div>
              <div>
                <Label>SALES REP NAME</Label>
                <Input
                  value={invoice.salesRepName}
                  onChange={(e) => setInvoice({ ...invoice, salesRepName: e.target.value })}
                  placeholder="Sales Representative"
                />
              </div>
              <div>
                <Label>CUSTOMER CONTACT</Label>
                <Input
                  value={invoice.customerContact}
                  onChange={(e) => setInvoice({ ...invoice, customerContact: e.target.value })}
                  placeholder="Phone or Mobile"
                />
              </div>
              <div>
                <Label>SHIPPING METHOD</Label>
                <Input
                  value={invoice.shippingMethod}
                  onChange={(e) => setInvoice({ ...invoice, shippingMethod: e.target.value })}
                  placeholder="e.g. AIR BORNE, COURIER, ROAD"
                />
              </div>
              <div>
                <Label>PAYMENT TERMS</Label>
                <Input
                  value={invoice.paymentTerms}
                  onChange={(e) => setInvoice({ ...invoice, paymentTerms: e.target.value })}
                  placeholder="e.g. PAID, CREDIT 30 DAYS, COD"
                />
              </div>
            </div>
          </div>

          {/* Line Items Section */}
          <div className="form-card-section">
            <div className="flex items-center justify-between mb-2">
              <h3 className="section-title mb-0">3. Items & Pricing</h3>
              <Button size="sm" variant="outline" onClick={handleAddItem}>
                <Plus className="mr-1 h-3.5 w-3.5" />
                Add Item
              </Button>
            </div>

            <div className="space-y-3">
              {invoice.items.map((item, idx) => (
                <div key={item.id || idx} className="p-3 border rounded-md bg-secondary/30 relative">
                  <div className="grid grid-cols-12 gap-2 items-end">
                    <div className="col-span-12 sm:col-span-5">
                      <Label className="text-xs">Select from Inventory or Description</Label>
                      {products.length > 0 && (
                        <select
                          className="w-full h-8 mb-1 rounded border border-input bg-background px-2 text-xs"
                          onChange={(e) => handleSelectProduct(idx, e.target.value)}
                          defaultValue=""
                        >
                          <option value="" disabled>-- Quick pick from Inventory --</option>
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} ({p.sku}) - {p.sellingPrice} {invoice.currency} (Stock: {p.stockQuantity})
                            </option>
                          ))}
                        </select>
                      )}
                      <Input
                        className="h-8 text-xs font-medium"
                        placeholder="e.g. IPHONE 18 PRO  256GB"
                        value={item.description}
                        onChange={(e) => handleItemChange(idx, "description", e.target.value)}
                      />
                    </div>

                    <div className="col-span-4 sm:col-span-2">
                      <Label className="text-xs">Item / SKU</Label>
                      <Input
                        className="h-8 text-xs"
                        placeholder="SKU"
                        value={item.sku}
                        onChange={(e) => handleItemChange(idx, "sku", e.target.value)}
                      />
                    </div>

                    <div className="col-span-3 sm:col-span-2">
                      <Label className="text-xs">Quantity</Label>
                      <Input
                        className="h-8 text-xs text-right"
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) => handleItemChange(idx, "quantity", e.target.value)}
                      />
                    </div>

                    <div className="col-span-4 sm:col-span-2">
                      <Label className="text-xs">Unit Price</Label>
                      <Input
                        className="h-8 text-xs text-right"
                        type="number"
                        min="0"
                        step="any"
                        value={item.unitPrice}
                        onChange={(e) => handleItemChange(idx, "unitPrice", e.target.value)}
                      />
                    </div>

                    <div className="col-span-1 flex justify-end">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:bg-destructive/10"
                        onClick={() => handleRemoveItem(idx)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="mt-2 text-right text-xs font-semibold text-muted-foreground">
                    Line Total: {new Intl.NumberFormat().format(item.amount)} {invoice.currency}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Totals & Account Settlement */}
          <div className="form-card-section">
            <h3 className="section-title">4. Charges, Amount in Words & Ledger Account</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>Insurance Coverage</Label>
                <Input
                  type="number"
                  min="0"
                  value={invoice.insuranceCoverage}
                  onChange={(e) =>
                    handleFeesChange(Number(e.target.value) || 0, invoice.freight)
                  }
                />
              </div>
              <div>
                <Label>Freight Charges</Label>
                <Input
                  type="number"
                  min="0"
                  value={invoice.freight}
                  onChange={(e) =>
                    handleFeesChange(invoice.insuranceCoverage, Number(e.target.value) || 0)
                  }
                />
              </div>

              <div className="sm:col-span-2">
                <Label>Amount in Words (Auto-generated)</Label>
                <Input
                  value={invoice.amountInWords}
                  onChange={(e) => setInvoice({ ...invoice, amountInWords: e.target.value })}
                  className="font-semibold text-xs tracking-wide bg-secondary/50"
                />
              </div>

              <div>
                <Label>Payment Status</Label>
                <select
                  className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs"
                  value={invoice.status}
                  onChange={(e) => setInvoice({ ...invoice, status: e.target.value as any })}
                >
                  <option value="paid">PAID (Record Inflow into Account)</option>
                  <option value="pending">PENDING (Unpaid / Customer Credit)</option>
                  <option value="draft">DRAFT</option>
                  <option value="delivered">DELIVERED</option>
                </select>
              </div>

              <div>
                <Label>Deposit / Credit To Account</Label>
                <select
                  className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs"
                  value={selectedAccountId}
                  onChange={(e) => setSelectedAccountId(e.target.value)}
                >
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} ({acc.type.toUpperCase()}) - Bal: {new Intl.NumberFormat().format(acc.currentBalance)} {acc.currency}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Right / Live Preview Panel */}
        {showLivePreview && (
          <div className="editor-preview-pane">
            <div className="preview-sticky-wrap">
              <div className="preview-label-tag">
                <Sparkles className="h-3 w-3 text-emerald-500" />
                Live Delivery Note Preview
              </div>
              <DeliveryNoteInvoice invoice={invoice} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
