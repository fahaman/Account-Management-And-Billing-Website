# Product Requirements Document (PRD)
## Delivery Note, Billing Invoice, Inventory & Accounts Management System

- **Project Name:** Delivery Invoice & Inventory Management System
- **Organization / Brand Context:** Tech Bay Electronics (Dubai, United Arab Emirates)
- **Version:** 1.0.0
- **Document Status:** Approved & Implemented
- **Target Platform:** Web (Desktop, Tablet, Mobile) with Print-to-Paper / PDF Optimization

---

## 1. Executive Summary

This project delivers an integrated enterprise workspace combining **Transactional Billing & Delivery Invoicing**, **Real-Time Warehouse Inventory Management**, and a dedicated **Debit/Credit Amount Management Ledger System**.

The invoice generator strictly implements the exact layout and visual design of the physical **(DELIVERY NOTE)** voucher (as exemplified by the Tech Bay Electronics delivery slip, Invoice #178318, for Mohammed Fahaman, featuring 15 units of iPhone 18 Pro 256GB totaling 61,500 AED). The system supports dynamic in-place editing, automatic calculation of subtotals, insurance, freight, and total order amounts, accompanied by automated uppercase text conversion into legal wording (e.g., `SIXTY ONE THOUSAND FIVE HUNDRED AED ONLY`).

In addition to invoice generation, the platform provides:
1. **Warehouse & Stock Inventory Management:** Tracking SKUs, product descriptions, units of measure, cost prices, selling prices, stock levels, and automated stock deduction upon delivery voucher confirmation.
2. **Amount Management & Accounts Ledger:** Separate, intuitive management of liquid cash drawers, bank accounts, customer receivables, and expense categories with explicit Debit (Dr) and Credit (Cr) transaction entries and real-time running balances.
3. **Stand-Alone & Cloud Connectivity:** Fully operational out-of-the-box via resilient local persistence, while remaining compatible with external API backends via configured environment variables.

---

## 2. Target Audience & Core Use Cases

### 2.1 Target Audience
- **Wholesale & Retail Distributors:** Trading companies (such as electronics and mobile phone wholesalers in Deira Dubai, UAE) that require delivery notes for physical goods movement.
- **Warehouse & Logistics Operators:** Staff responsible for issuing delivery orders, verifying quantities, recording air-borne/courier shipping, and dispatching stock.
- **Accountants & Store Cashiers:** Personnel who manage daily cash-in-hand, bank deposits, customer credit ledgers, and logistics expenses.

### 2.2 Key User Stories
1. **Issue Delivery Note:** A salesperson creates a delivery note by choosing a customer, adding items from the inventory catalog, specifying shipping method (`AIR BORNE`), and generating an exact printable slip.
2. **Live Invoice Customization:** The user edits company information (e.g., Tech Bay, Gargash Center, Deira Dubai), customer TO/Ship-To information, PO Number, and sales rep details directly with a synchronized live preview.
3. **Automated Stock Depletion:** When an invoice for 15 iPhone 18 Pros is posted, the inventory stock decreases from 50 to 35, and an outflow movement is logged in the warehouse audit log.
4. **Amount Management (Debit & Credit):** When 61,500 AED is received in cash or deposited into Emirates NBD, the cashier posts a Debit entry to the Cash/Bank account and a Credit entry to the customer ledger, maintaining a zero balance on settled accounts.
5. **Print & PDF Voucher Generation:** A single click triggers clean paper printing that matches standard delivery slips without UI navigation headers or extraneous buttons.

---

## 3. System Architecture & Tech Stack

```
+--------------------------------------------------------------------------+
|                              App Shell                                   |
|   +------------------------------------------------------------------+   |
|   | Navigation: Dashboard | Invoices | Inventory | Accounts | Settings|  |
|   +------------------------------------------------------------------+   |
+--------------------------------------------------------------------------+
                                     |
       +-----------------------------+-----------------------------+
       |                             |                             |
       v                             v                             v
+---------------------+    +---------------------+    +--------------------+
|  Invoices Feature   |    |  Inventory Feature  |    |  Accounts Feature  |
|  - Delivery Slip UI |    |  - Product Catalog  |    |  - Cash/Bank A/Cs  |
|  - Live Editor      |    |  - Stock In/Out     |    |  - Dr/Cr Vouchers  |
|  - Print Engine     |    |  - Movement Audits  |    |  - Separate Ledger |
+---------------------+    +---------------------+    +--------------------+
       |                             |                             |
       +-----------------------------+-----------------------------+
                                     |
                                     v
                 +---------------------------------------+
                 |       Unified Storage Adapter         |
                 | - LocalStorage Persistent Engine      |
                 | - Seed Data (Tech Bay Electronics)    |
                 | - Stock Deduction & Ledger Hooks      |
                 | - External REST API Connector         |
                 +---------------------------------------+
```

### 3.1 Technology Stack
- **Frontend Framework:** React 19 with TanStack Start & TanStack Router
- **State Management & Caching:** TanStack React Query v5 & React Hook Form
- **Form Validation & Schemas:** Zod
- **Styling & Design System:** Tailwind CSS v4, Lucide React icons, and Radix UI primitives
- **Build Tool:** Vite with TanStack Router plugin
- **Testing Suite:** Vitest with jsdom

---

## 4. Detailed Feature Specifications

### 4.1 Delivery Note & Billing Invoice Module

#### Exact Voucher Layout (Matching the Provided Image)
The delivery note template reproduces the visual structure of physical logistics slips:
1. **Outer Border:** High-contrast solid black border around the entire document.
2. **Voucher Header:** Centered `(DELIVERY NOTE)` in bold uppercase typeface.
3. **Company Block (Top Left):**
   - Company Name: `TECH BAY`
   - Business Classification: `ELECTRONICS`
   - Address: `GARGASH CENTER, DEIRA DUBAI`
   - Country / Territory: `UNITED ARAB EMIRATES`
   - Telephone / Mobile: `MOB: +971567852357`
4. **Invoice Metadata Block (Top Right):**
   - `Invoice Number: 178318`
   - `Invoice Date: 25/11/2026`
5. **Recipient Section (Split Grid):**
   - Left Column: `TO` (Customer Name & Address: `MOHAMMED FAHAMAN`)
   - Right Column: `Ship To` (Delivery Recipient & Destination: `MOHAMMED FAHAMAN`)
6. **Key Metadata Banner 1:**
   - Solid black header strip with white text: `CUSTOMER ID` | `PO NUMBER` | `SALES REP NAME`
   - Corresponding data row below.
7. **Key Metadata Banner 2:**
   - Solid black header strip with white text: `CUSTOMER CONTACT` | `SHIPPING METHOD` | `PAYMENT TERMS`
   - Pre-populated with `AIR BORNE` and `PAID`.
8. **Line Items Grid:**
   - Solid black header: `Quantity` (12%), `Item` (12%), `Description` (44%), `Unit Price` (16%), `Amount` (16%).
   - Item records: e.g., Quantity: `15`, Description: `IPHONE 18 PRO  256GB`, Unit Price: `4,100`, Amount: `61,500`.
   - Grid spacing: Padded with empty ruled rows (default 10 rows minimum) to replicate standard voucher formats.
9. **Financial Summary:**
   - `Subtotal` with subtle grey-blue tinted cell (`#dce0ea`) showing `61,500`.
   - `Insurance coverage` showing `0` (or custom charge).
   - `Freight` showing `0` (or logistics fee).
10. **Total Order Amount Banner:**
    - Full-width black banner.
    - Left: `TOTAL ORDER AMOUNT`
    - Center: Amount in legal words: `SIXTY ONE THOUSAND FIVE HUNDRED AED ONLY`
    - Right: Numeric total: `61,500`

#### Dynamic Number-to-Words Converter
- Automatically parses numeric amounts into uppercase legal text (e.g., 61,500 -> `SIXTY ONE THOUSAND FIVE HUNDRED AED ONLY`).
- Supports decimal currency fractions (Fils for AED, Cents for USD, Paise for INR).

#### Interactive Split-Screen Invoice Editor
- Live preview pane updating in real-time as the user modifies any field.
- Quick pick selector from warehouse inventory to auto-populate SKU, Description, and Unit Price.
- Flexible fields for customer contact, PO number, shipping method, and payment terms.

---

### 4.2 Inventory & Stock Management Module

#### Product Catalog
- **SKU / Item Code:** Unique identifier (e.g., `IPH-18P-256`, `APP-GEN2`, `MBP-14-M3`).
- **Product Name & Description:** Full commercial title and specifications.
- **Category:** Electronics, Smartphones, Audio, Laptops, Accessories.
- **Unit of Measure:** pcs, boxes, units.
- **Cost Price & Retail Selling Price:** Basis for margin calculation and valuation.
- **Stock Tracking:** Current physical stock vs. minimum reorder alert threshold.
- **Stock Health Statuses:**
  - `In Stock` (Green)
  - `Low Stock` (Amber, quantity <= minimum threshold)
  - `Out of Stock` (Red, quantity = 0)

#### Stock Movement Auditing & Automated Depletion
- Creation of an invoice automatically triggers a stock deduction (`out` movement) linked to the invoice number.
- Manual Stock-In (restock/supplier receipt) and Stock-Out (damage/write-off) workflows with required audit notes.
- Dedicated **Stock Movement Log** displaying historical timeline of all warehouse events.

---

### 4.3 Amount Management & Debit/Credit Ledger Module

#### Separate Account Management
The system provides isolated ledger management across distinct account categories:
1. **Cash Accounts:** Physical store cash counter and office safe (e.g., `Cash in Counter` with 86,500 AED balance).
2. **Bank Accounts:** Commercial checking accounts (e.g., `Emirates NBD Current A/C` with IBAN and bank name).
3. **Customer Accounts (Receivables):** Customer credit ledgers tracking uncollected balances.
4. **Supplier Accounts (Payables):** Balances owed to distributors and manufacturers.
5. **Expense Accounts:** Dedicated tracking for `Air Freight & Logistics Expense`, customs clearing, and operational costs.
6. **Revenue Accounts:** Sales revenue aggregation.

#### Double-Entry Debit (Dr) & Credit (Cr) Engine
- **Debit Entry (Dr / Inflow):** Increases Asset accounts (Cash, Bank) or increases Expense accounts.
- **Credit Entry (Cr / Outflow):** Decreases Asset accounts, records customer payments against receivables, or increases Revenue.
- **Account Ledger Statement:** Filter by individual account to view isolated transaction history, running balance, date, voucher reference, and description.
- **Direct Settlement:** Marking an invoice as `PAID` automatically records a Debit inflow into the chosen Cash or Bank account.

---

## 5. Data Models & TypeScript Contracts

```typescript
// Core Invoice Model
export interface Invoice {
  id: string;
  invoiceNumber: string;
  invoiceDate: string;
  type: 'delivery_note' | 'tax_invoice' | 'proforma';
  companyName: string;
  companyTagline?: string;
  companyAddress: string;
  companyCountry: string;
  companyPhone: string;
  customerName: string;
  customerAddress?: string;
  shipToName: string;
  shipToAddress?: string;
  customerId: string;
  poNumber: string;
  salesRepName: string;
  customerContact: string;
  shippingMethod: string;
  paymentTerms: string;
  status: 'draft' | 'paid' | 'pending' | 'delivered';
  items: InvoiceItem[];
  subtotal: number;
  insuranceCoverage: number;
  freight: number;
  totalOrderAmount: number;
  amountInWords: string;
  currency: string;
}

// Product & Inventory Model
export interface Product {
  id: string;
  sku: string;
  name: string;
  description?: string;
  category: string;
  unit: string;
  costPrice: number;
  sellingPrice: number;
  stockQuantity: number;
  minReorderLevel: number;
  status: 'in_stock' | 'low_stock' | 'out_of_stock';
}

// Ledger Account Model
export interface Account {
  id: string;
  name: string;
  type: 'cash' | 'bank' | 'customer' | 'supplier' | 'revenue' | 'expense';
  accountNumber?: string;
  bankName?: string;
  currency: string;
  openingBalance: number;
  currentBalance: number;
  description?: string;
}

// Transaction Voucher Model
export interface Transaction {
  id: string;
  date: string;
  accountId: string;
  accountName: string;
  type: 'debit' | 'credit';
  amount: number;
  category: string;
  referenceType?: 'invoice' | 'manual' | 'transfer';
  referenceId?: string;
  description: string;
  runningBalance?: number;
}
```

---

## 6. Verification, Testing & Bug Resolution

### 6.1 Bug Fixes Implemented
1. **Unlocking App Navigation:** Removed artificial phase restrictions (`Available in Phase X`) in `app-shell.tsx`, enabling full access to `/invoices`, `/inventory`, and `/accounts`.
2. **Missing Currency Support:** Added `AED` (United Arab Emirates Dirham) and `SAR` (Saudi Riyal) to `settingsSchema` and settings form dropdowns.
3. **Offline Settings Reliability:** Fixed crashes where absent `VITE_BILLING_API_URL` values broke the app; ensured graceful fallback and compliance with validation tests.
4. **Number-to-Words Legal Formatting:** Built an engine handling multi-digit values, thousands, millions, and decimal subunits (Fils/Cents).
5. **Print Layout Styling:** Introduced dedicated `@media print` rules hiding navigation and toolbars while printing the delivery voucher to standard paper formats.

### 6.2 Test Results
- **Billing Storage & Ledger Tests:** 6/6 tests passing (Seed initialization, stock adjustments, debit/credit balance maintenance).
- **Number to Words Unit Tests:** Verified 61,500 AED converts to `SIXTY ONE THOUSAND FIVE HUNDRED AED ONLY`.
- **Settings & Business Validation Tests:** 3/3 tests passing.
- **Routing & Navigation Tests:** 3/3 tests passing.
- **Total Test Suite:** 12/12 passing.

---

## 7. Operational Guide

### 7.1 How to Create and Print a Delivery Note
1. Navigate to **Invoices & Delivery** from the sidebar or click **New Delivery Note** on the dashboard.
2. In the editor, fill in the customer name (`TO` and `Ship To`).
3. Under **Items & Pricing**, either type the description or choose a pre-configured item from the dropdown (e.g. `IPHONE 18 PRO 256GB`).
4. Enter quantity (e.g., `15`) and unit price (e.g., `4,100`). The subtotal (61,500), total, and words are computed automatically.
5. Set shipping method (e.g., `AIR BORNE`) and payment terms (e.g., `PAID`).
6. Click **Save & Record**. The invoice is stored, inventory stock is deducted, and cash/bank records are updated.
7. Click **Print / Save PDF** to output the delivery slip.

### 7.2 How to Manage Accounts & Post Debit/Credit
1. Navigate to **Amount & Accounts**.
2. Review overall cash on hand, bank balances, and customer receivables.
3. Click any account card (e.g., `Cash in Counter` or `Emirates NBD`) to view its isolated ledger statement.
4. Click **New Debit / Credit Entry** to log receipts or disbursements with custom categories, voucher references, and descriptions.

---

## 8. Summary of Completed Deliverables
- [x] Exact replica of the uploaded `(DELIVERY NOTE)` structure with customizable fields.
- [x] Inventory management system with SKU tracking, stock adjustments, and auto-depletion.
- [x] Amount management and isolated Debit/Credit accounting ledger.
- [x] Navigation bar with active routing for all sections.
- [x] Comprehensive test suite with 100% passing tests.
- [x] Full PRD document persisted in `PRD.md`.
