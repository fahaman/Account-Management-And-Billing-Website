import React, { useRef } from "react";
import { Invoice } from "@/types/billing";
import { Printer, Download, Edit3, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

interface DeliveryNoteInvoiceProps {
  invoice: Invoice;
  onEdit?: () => void;
  onBack?: () => void;
  isEditable?: boolean;
  onUpdateInvoice?: (updated: Invoice) => void;
}

export function DeliveryNoteInvoice({
  invoice,
  onEdit,
  onBack,
  isEditable = false,
  onUpdateInvoice,
}: DeliveryNoteInvoiceProps) {
  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    window.print();
  };

  // We ensure at least 10 rows to match the exact visual style of the attached image voucher
  const minRows = 10;
  const emptyRowsCount = Math.max(0, minRows - invoice.items.length);
  const emptyRows = Array.from({ length: emptyRowsCount });

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat("en-US", {
      minimumFractionDigits: num % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(num || 0);
  };

  return (
    <div className="delivery-invoice-container">
      {/* Top action bar (hidden during print) */}
      <div className="invoice-action-bar no-print">
        {onBack && (
          <Button variant="outline" size="sm" onClick={onBack}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Invoices
          </Button>
        )}
        <div className="flex-1" />
        {onEdit && (
          <Button variant="secondary" size="sm" onClick={onEdit}>
            <Edit3 className="mr-2 h-4 w-4" />
            Edit Details
          </Button>
        )}
        <Button variant="default" size="sm" onClick={handlePrint} className="bg-emerald-600 hover:bg-emerald-700 text-white">
          <Printer className="mr-2 h-4 w-4" />
          Print / Save PDF
        </Button>
      </div>

      {/* Main Delivery Note Sheet - Exact structure matching the user's uploaded image */}
      <div className="delivery-note-wrapper" ref={printRef}>
        <div className="delivery-note-sheet">
          {/* Top Title */}
          <div className="delivery-note-title">
            (DELIVERY NOTE)
          </div>

          {/* Header Row: Company Details & Invoice Meta */}
          <div className="delivery-note-header">
            <div className="company-details">
              <div className="company-name">{invoice.companyName || "TECH BAY"}</div>
              {invoice.companyTagline && (
                <div className="company-tagline">{invoice.companyTagline}</div>
              )}
              {invoice.companyAddress && (
                <div className="company-line">{invoice.companyAddress}</div>
              )}
              {invoice.companyCountry && (
                <div className="company-line">{invoice.companyCountry}</div>
              )}
              {invoice.companyPhone && (
                <div className="company-line">MOB: {invoice.companyPhone}</div>
              )}
            </div>

            <div className="invoice-meta">
              <div className="meta-line">
                <span className="meta-label">Invoice Number:</span>
                <span className="meta-value">{invoice.invoiceNumber || "178318"}</span>
              </div>
              <div className="meta-line">
                <span className="meta-label">Invoice Date:</span>
                <span className="meta-value">{invoice.invoiceDate || "25/11/2026"}</span>
              </div>
            </div>
          </div>

          {/* TO & SHIP TO Split Section */}
          <div className="recipient-section">
            <div className="recipient-col to-col">
              <div className="recipient-label">TO</div>
              <div className="recipient-name">{invoice.customerName || "MOHAMMED FAHAMAN"}</div>
              {invoice.customerAddress && (
                <div className="recipient-address">{invoice.customerAddress}</div>
              )}
            </div>
            <div className="recipient-col ship-to-col">
              <div className="recipient-label">Ship To</div>
              <div className="recipient-name">{invoice.shipToName || invoice.customerName || "MOHAMMED FAHAMAN"}</div>
              {invoice.shipToAddress && (
                <div className="recipient-address">{invoice.shipToAddress}</div>
              )}
            </div>
          </div>

          {/* Meta Banner 1: CUSTOMER ID | PO NUMBER | SALES REP NAME */}
          <div className="meta-table-block">
            <div className="meta-table-header">
              <div className="meta-cell-header" style={{ width: "40%" }}>CUSTOMER ID</div>
              <div className="meta-cell-header" style={{ width: "30%" }}>PO NUMBER</div>
              <div className="meta-cell-header" style={{ width: "30%" }}>SALES REP NAME</div>
            </div>
            <div className="meta-table-row">
              <div className="meta-cell-value" style={{ width: "40%" }}>{invoice.customerId || invoice.customerName || "MOHAMMED FAHAMAN"}</div>
              <div className="meta-cell-value" style={{ width: "30%" }}>{invoice.poNumber || ""}</div>
              <div className="meta-cell-value" style={{ width: "30%" }}>{invoice.salesRepName || ""}</div>
            </div>
          </div>

          {/* Meta Banner 2: CUSTOMER CONTACT | SHIPPING METHOD | PAYMENT TERMS */}
          <div className="meta-table-block">
            <div className="meta-table-header">
              <div className="meta-cell-header" style={{ width: "40%" }}>CUSTOMER CONTACT</div>
              <div className="meta-cell-header" style={{ width: "30%" }}>SHIPPING METHOD</div>
              <div className="meta-cell-header" style={{ width: "30%" }}>PAYMENT TERMS</div>
            </div>
            <div className="meta-table-row">
              <div className="meta-cell-value" style={{ width: "40%" }}>{invoice.customerContact || ""}</div>
              <div className="meta-cell-value" style={{ width: "30%" }}>{invoice.shippingMethod || "AIR BORNE"}</div>
              <div className="meta-cell-value" style={{ width: "30%" }}>{invoice.paymentTerms || "PAID"}</div>
            </div>
          </div>

          {/* Line Items Table */}
          <div className="items-table-wrapper">
            <table className="delivery-items-table">
              <thead>
                <tr>
                  <th style={{ width: "12%" }}>Quantity</th>
                  <th style={{ width: "12%" }}>Item</th>
                  <th style={{ width: "44%" }}>Description</th>
                  <th style={{ width: "16%" }}>Unit Price</th>
                  <th style={{ width: "16%" }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((item, idx) => (
                  <tr key={item.id || idx}>
                    <td className="text-right pr-3">{item.quantity}</td>
                    <td className="text-center">{item.sku || ""}</td>
                    <td className="text-left pl-3">{item.description}</td>
                    <td className="text-right pr-3">{formatNumber(item.unitPrice)}</td>
                    <td className="text-right pr-3">{formatNumber(item.amount)}</td>
                  </tr>
                ))}
                {emptyRows.map((_, i) => (
                  <tr key={`empty-${i}`} className="empty-row">
                    <td>&nbsp;</td>
                    <td></td>
                    <td></td>
                    <td></td>
                    <td></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Subtotal, Insurance, Freight Section */}
          <div className="summary-block">
            <div className="summary-spacer" />
            <div className="summary-calculations">
              <div className="summary-row">
                <span className="summary-label">Subtotal</span>
                <span className="summary-val subtotal-tint">{formatNumber(invoice.subtotal)}</span>
              </div>
              <div className="summary-row">
                <span className="summary-label">Insurance coverage</span>
                <span className="summary-val">{formatNumber(invoice.insuranceCoverage || 0)}</span>
              </div>
              <div className="summary-row">
                <span className="summary-label">Freight</span>
                <span className="summary-val">{formatNumber(invoice.freight || 0)}</span>
              </div>
            </div>
          </div>

          {/* Bottom Total Banner: TOTAL ORDER AMOUNT | WORDS | AMOUNT */}
          <div className="total-order-banner">
            <div className="total-title">TOTAL ORDER AMOUNT</div>
            <div className="total-words">{invoice.amountInWords || "SIXTY ONE THOUSAND FIVE HUNDRED AED ONLY"}</div>
            <div className="total-amount">{formatNumber(invoice.totalOrderAmount)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
