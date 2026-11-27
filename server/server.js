const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");
// Look for .env in server/ directory first, then root directory
require("dotenv").config({ path: path.join(__dirname, ".env") });
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI;

// Middleware
app.use(cors());
app.use(express.json({ limit: "10mb" }));

// -------------------------------------------------------------
// MongoDB Schemas & Models
// -------------------------------------------------------------

const InvoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: { type: String, required: true, unique: true, index: true },
    invoiceDate: { type: String, required: true },
    type: { type: String, default: "delivery_note" },
    companyName: { type: String, default: "TECH BAY" },
    companyTagline: { type: String, default: "ELECTRONICS" },
    companyAddress: { type: String, default: "GARGASH CENTER, DEIRA DUBAI" },
    companyCountry: { type: String, default: "UNITED ARAB EMIRATES" },
    companyPhone: { type: String, default: "+971567852357" },
    customerName: { type: String, required: true },
    customerAddress: { type: String, default: "" },
    shipToName: { type: String, default: "" },
    shipToAddress: { type: String, default: "" },
    customerId: { type: String, default: "" },
    poNumber: { type: String, default: "" },
    salesRepName: { type: String, default: "" },
    customerContact: { type: String, default: "" },
    shippingMethod: { type: String, default: "AIR BORNE" },
    paymentTerms: { type: String, default: "PAID" },
    status: { type: String, enum: ["paid", "pending", "draft", "delivered"], default: "paid" },
    items: [
      {
        id: String,
        sku: String,
        description: String,
        quantity: Number,
        unitPrice: Number,
        amount: Number,
      },
    ],
    subtotal: { type: Number, default: 0 },
    insuranceCoverage: { type: Number, default: 0 },
    freight: { type: Number, default: 0 },
    totalOrderAmount: { type: Number, default: 0 },
    amountInWords: { type: String, default: "" },
    currency: { type: String, default: "AED" },
  },
  { timestamps: true }
);

const ProductSchema = new mongoose.Schema(
  {
    sku: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    description: { type: String, default: "" },
    category: { type: String, default: "General" },
    unit: { type: String, default: "pcs" },
    costPrice: { type: Number, default: 0 },
    sellingPrice: { type: Number, default: 0 },
    stockQuantity: { type: Number, default: 0 },
    minReorderLevel: { type: Number, default: 5 },
    status: { type: String, enum: ["in_stock", "low_stock", "out_of_stock"], default: "in_stock" },
  },
  { timestamps: true }
);

const AccountSchema = new mongoose.Schema(
  {
    accountId: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    type: { type: String, enum: ["cash", "bank", "customer", "supplier", "revenue", "expense"], default: "cash" },
    accountNumber: { type: String, default: "" },
    bankName: { type: String, default: "" },
    currency: { type: String, default: "AED" },
    openingBalance: { type: Number, default: 0 },
    currentBalance: { type: Number, default: 0 },
    description: { type: String, default: "" },
  },
  { timestamps: true }
);

const TransactionSchema = new mongoose.Schema(
  {
    date: { type: String, required: true },
    accountId: { type: String, required: true, index: true },
    accountName: { type: String, required: true },
    type: { type: String, enum: ["debit", "credit"], required: true },
    amount: { type: Number, required: true },
    category: { type: String, default: "General" },
    referenceType: { type: String, default: "manual" },
    referenceId: { type: String, default: "" },
    description: { type: String, default: "" },
    runningBalance: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const SettingSchema = new mongoose.Schema(
  {
    businessName: { type: String, default: "TECH BAY" },
    email: { type: String, default: "contact@techbay.ae" },
    phone: { type: String, default: "+971567852357" },
    address: { type: String, default: "GARGASH CENTER, DEIRA DUBAI" },
    city: { type: String, default: "DUBAI" },
    state: { type: String, default: "DUBAI" },
    postalCode: { type: String, default: "00000" },
    gstin: { type: String, default: "" },
    currency: { type: String, default: "AED" },
    invoicePrefix: { type: String, default: "INV" },
    defaultTax: { type: Number, default: 0 },
    bankName: { type: String, default: "Emirates NBD" },
    accountName: { type: String, default: "Tech Bay Electronics LLC" },
    accountNumber: { type: String, default: "102847291001" },
    ifsc: { type: String, default: "" },
    terms: { type: String, default: "1. Goods once sold will not be returned without original delivery slip." },
    footer: { type: String, default: "Thank you for your business with Tech Bay Electronics!" },
    logo: { type: String, default: "" },
  },
  { timestamps: true }
);

const Invoice = mongoose.model("Invoice", InvoiceSchema);
const Product = mongoose.model("Product", ProductSchema);
const Account = mongoose.model("Account", AccountSchema);
const Transaction = mongoose.model("Transaction", TransactionSchema);
const Setting = mongoose.model("Setting", SettingSchema);

// -------------------------------------------------------------
// REST API Routes
// -------------------------------------------------------------

// Health check
app.get("/api/v1/health", (req, res) => {
  res.json({
    success: true,
    status: "ok",
    database: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
    timestamp: new Date().toISOString(),
  });
});

// Settings API
app.get("/api/v1/settings", async (req, res) => {
  try {
    let setting = await Setting.findOne();
    if (!setting) {
      setting = await Setting.create({});
    }
    res.json({ success: true, data: setting });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.put("/api/v1/settings", async (req, res) => {
  try {
    let setting = await Setting.findOne();
    if (!setting) {
      setting = new Setting(req.body);
    } else {
      Object.assign(setting, req.body);
    }
    await setting.save();
    res.json({ success: true, data: setting });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// Invoices API
app.get("/api/v1/invoices", async (req, res) => {
  try {
    const invoices = await Invoice.find().sort({ createdAt: -1 });
    res.json({ success: true, data: invoices });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Create or Update Invoice (Upsert by invoiceNumber)
app.post("/api/v1/invoices", async (req, res) => {
  try {
    const invoiceData = req.body;
    const invNum = invoiceData.invoiceNumber;
    if (!invNum) {
      return res.status(400).json({ success: false, message: "Invoice number is required" });
    }

    const existing = await Invoice.findOne({ invoiceNumber: invNum });
    const isNew = !existing;

    invoiceData.updatedAt = new Date().toISOString();
    if (isNew && !invoiceData.createdAt) {
      invoiceData.createdAt = new Date().toISOString();
    }

    const invoice = await Invoice.findOneAndUpdate(
      { invoiceNumber: invNum },
      { $set: invoiceData },
      { upsert: true, new: true, runValidators: true }
    );

    // If new invoice, deduct stock for items
    if (isNew && invoice.items && invoice.items.length > 0) {
      for (const item of invoice.items) {
        if (item.quantity > 0) {
          const product = await Product.findOne({
            $or: [{ sku: item.sku }, { name: item.description }],
          });
          if (product) {
            product.stockQuantity = Math.max(0, product.stockQuantity - item.quantity);
            if (product.stockQuantity <= 0) product.status = "out_of_stock";
            else if (product.stockQuantity <= product.minReorderLevel) product.status = "low_stock";
            else product.status = "in_stock";
            await product.save();
          }
        }
      }
    }

    // If paid and new, record debit transaction into Cash/Bank
    if (isNew && invoice.status === "paid") {
      const cashAccount = await Account.findOne({ accountId: "acc-cash" });
      if (cashAccount) {
        cashAccount.currentBalance += invoice.totalOrderAmount;
        await cashAccount.save();

        await Transaction.create({
          date: invoice.invoiceDate.includes("/")
            ? invoice.invoiceDate.split("/").reverse().join("-")
            : invoice.invoiceDate || new Date().toISOString().split("T")[0],
          accountId: cashAccount.accountId,
          accountName: cashAccount.name,
          type: "debit",
          amount: invoice.totalOrderAmount,
          category: "Customer Payment",
          referenceType: "invoice",
          referenceId: invoice.invoiceNumber,
          description: `Payment for Delivery Note #${invoice.invoiceNumber} (${invoice.customerName})`,
          runningBalance: cashAccount.currentBalance,
        });
      }
    }

    res.status(200).json({
      success: true,
      data: invoice,
      message: `Invoice #${invoice.invoiceNumber} updated in MongoDB Atlas successfully`,
    });
  } catch (err) {
    console.error("Error saving invoice:", err);
    res.status(400).json({ success: false, message: err.message });
  }
});

// Update Invoice via PUT
app.put("/api/v1/invoices/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const updateData = { ...req.body, updatedAt: new Date().toISOString() };
    const invoice = await Invoice.findOneAndUpdate(
      { $or: [{ _id: mongoose.isValidObjectId(id) ? id : null }, { invoiceNumber: id }] },
      { $set: updateData },
      { new: true, runValidators: true }
    );
    if (!invoice) {
      return res.status(404).json({ success: false, message: "Invoice not found" });
    }
    res.json({ success: true, data: invoice, message: "Invoice updated in MongoDB Atlas" });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

app.delete("/api/v1/invoices/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const filter = mongoose.isValidObjectId(id) ? { $or: [{ _id: id }, { invoiceNumber: id }] } : { invoiceNumber: id };
    const deleted = await Invoice.findOneAndDelete(filter);
    res.json({ success: true, message: "Invoice deleted from MongoDB Atlas", data: deleted });
  } catch (err) {
    console.error("Error deleting invoice:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// Products API
app.get("/api/v1/products", async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json({ success: true, data: products });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.post("/api/v1/products", async (req, res) => {
  try {
    const productData = req.body;
    productData.updatedAt = new Date().toISOString();

    const product = await Product.findOneAndUpdate(
      { sku: productData.sku },
      { $set: productData },
      { upsert: true, new: true, runValidators: true }
    );
    res.status(200).json({ success: true, data: product });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

app.put("/api/v1/products/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const filter = mongoose.isValidObjectId(id) ? { $or: [{ _id: id }, { sku: id }] } : { sku: id };
    const product = await Product.findOneAndUpdate(
      filter,
      req.body,
      { new: true }
    );
    res.json({ success: true, data: product });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

app.delete("/api/v1/products/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const filter = mongoose.isValidObjectId(id) ? { $or: [{ _id: id }, { sku: id }] } : { sku: id };
    await Product.findOneAndDelete(filter);
    res.json({ success: true, message: "Product deleted" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Accounts & Transactions API
app.get("/api/v1/accounts", async (req, res) => {
  try {
    const accounts = await Account.find().sort({ createdAt: 1 });
    res.json({ success: true, data: accounts });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.post("/api/v1/accounts", async (req, res) => {
  try {
    const accountData = { ...req.body };
    if (!accountData.accountId) {
      accountData.accountId = "acc-" + Date.now();
    }
    const account = await Account.findOneAndUpdate(
      { accountId: accountData.accountId },
      { $set: accountData },
      { upsert: true, new: true, runValidators: true }
    );
    res.status(200).json({ success: true, data: account });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

app.put("/api/v1/accounts/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const filter = mongoose.isValidObjectId(id) ? { $or: [{ _id: id }, { accountId: id }] } : { accountId: id };
    const account = await Account.findOneAndUpdate(
      filter,
      req.body,
      { new: true }
    );
    res.json({ success: true, data: account });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

app.delete("/api/v1/accounts/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const filter = mongoose.isValidObjectId(id) ? { $or: [{ _id: id }, { accountId: id }] } : { accountId: id };
    await Account.findOneAndDelete(filter);
    // Also remove associated transactions
    await Transaction.deleteMany({ accountId: id });
    res.json({ success: true, message: "Account and associated transactions deleted" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.delete("/api/v1/transactions/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const filter = mongoose.isValidObjectId(id) ? { $or: [{ _id: id }, { id: id }] } : { id: id };
    const tx = await Transaction.findOneAndDelete(filter);
    if (tx) {
      // Revert account balance
      const account = await Account.findOne({ accountId: tx.accountId });
      if (account) {
        const revertDelta = tx.type === "debit" ? -tx.amount : tx.amount;
        account.currentBalance += revertDelta;
        await account.save();
      }
    }
    res.json({ success: true, message: "Transaction deleted" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});
    res.json({ success: true, message: "Transaction deleted" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.get("/api/v1/transactions", async (req, res) => {
  try {
    const filter = req.query.accountId ? { accountId: req.query.accountId } : {};
    const transactions = await Transaction.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, data: transactions });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.post("/api/v1/transactions", async (req, res) => {
  try {
    const { accountId, type, amount, category, description, date, referenceId } = req.body;
    const account = await Account.findOne({ accountId });
    if (!account) return res.status(404).json({ success: false, message: "Account not found" });

    const delta = type === "debit" ? amount : -amount;
    account.currentBalance += delta;
    await account.save();

    const tx = new Transaction({
      date: date || new Date().toISOString().split("T")[0],
      accountId: account.accountId,
      accountName: account.name,
      type,
      amount,
      category,
      referenceId,
      description,
      runningBalance: account.currentBalance,
    });
    await tx.save();

    res.status(201).json({ success: true, data: tx, accountBalance: account.currentBalance });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// -------------------------------------------------------------
// Health Check Endpoint (Render & Uptime Monitoring)
// -------------------------------------------------------------
app.get("/", (req, res) => {
  res.send("Billing & Delivery Note API is running.");
});

app.get("/api/v1/health", (req, res) => {
  const isConnected = mongoose.connection.readyState === 1;
  res.json({
    status: isConnected ? "connected" : "database_disconnected",
    database: isConnected ? "MongoDB Atlas Connected" : "Connecting / IP Whitelist required",
    timestamp: new Date().toISOString(),
  });
});

// -------------------------------------------------------------
// Connect to MongoDB & Start Server
// -------------------------------------------------------------
if (!MONGODB_URI) {
  console.error("FATAL: MONGODB_URI is not set in server/.env");
  process.exit(1);
}

// Start HTTP server immediately so cloud platforms (Render, Railway) bind PORT
const server = app.listen(PORT, () => {
  console.log(`🚀 Billing API Backend running on port ${PORT} (http://localhost:${PORT}/api/v1)`);
});

// Connect to MongoDB Atlas
mongoose
  .connect(MONGODB_URI, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 8000,
  })
  .then(() => {
    console.log("✅ Successfully connected to MongoDB Atlas!");
  })
  .catch((err) => {
    console.error("\n❌ Failed to connect to MongoDB Atlas:", err.message);
    console.error("\n👉 Action Required for Render Cloud Deployment:");
    console.error("   1. Open MongoDB Atlas (https://cloud.mongodb.com).");
    console.error("   2. In the left menu under 'Security', click 'Network Access'.");
    console.error("   3. Click '+ Add IP Address'.");
    console.error("   4. Click 'ALLOW ACCESS FROM ANYWHERE' (adds 0.0.0.0/0).");
    console.error("   5. Click 'Confirm'. (This allows cloud providers like Render to connect).\n");
  });
