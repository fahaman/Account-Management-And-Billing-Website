import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  Building2,
  ChevronRight,
  CircleDashed,
  FileText,
  Plus,
  Receipt,
  TrendingUp,
  Wallet,
  CheckCircle,
  Eye,
  ArrowRightLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { billingStorage } from "@/lib/billing-storage";
import { Invoice, Product, Transaction, Account } from "@/types/billing";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — Delivery Invoice" },
      {
        name: "description",
        content:
          "Your Delivery Invoice business dashboard for sales, outstanding balances, inventory and workspace setup.",
      },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  const refresh = () => {
    setInvoices(billingStorage.getInvoices());
    setProducts(billingStorage.getProducts());
    setAccounts(billingStorage.getAccounts());
    setTransactions(billingStorage.getTransactions());
  };

  useEffect(() => {
    refresh();
    billingStorage.syncFromBackend().finally(() => {
      refresh();
    });

    const handleUpdate = () => refresh();
    window.addEventListener("billing_storage_update", handleUpdate);
    return () => window.removeEventListener("billing_storage_update", handleUpdate);
  }, []);

  const totalSales = invoices.reduce((sum, inv) => sum + inv.totalOrderAmount, 0);
  const paidSales = invoices
    .filter((inv) => inv.status === "paid")
    .reduce((sum, inv) => sum + inv.totalOrderAmount, 0);
  const receivables = totalSales - paidSales;
  const cashAndBank = accounts
    .filter((a) => a.type === "cash" || a.type === "bank")
    .reduce((sum, a) => sum + a.currentBalance, 0);
  const lowStockCount = products.filter((p) => p.stockQuantity <= p.minReorderLevel).length;

  const formatNumber = (num: number) =>
    new Intl.NumberFormat("en-US", {
      minimumFractionDigits: num % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(num);

  const metrics = [
    {
      label: "Total Sales",
      value: `${formatNumber(totalSales)} AED`,
      icon: TrendingUp,
      color: "emerald",
      note: `${invoices.length} delivery vouchers issued`,
      direction: ArrowUpRight,
    },
    {
      label: "Customer Receivables",
      value: `${formatNumber(receivables)} AED`,
      icon: ArrowDownLeft,
      color: "blue",
      note: receivables > 0 ? "Pending customer balance" : "All customer accounts settled",
      direction: CircleDashed,
    },
    {
      label: "Liquid Funds (Cash & Bank)",
      value: `${formatNumber(cashAndBank)} AED`,
      icon: Wallet,
      color: "lilac",
      note: `${accounts.length} active ledger accounts`,
      direction: ArrowUpRight,
    },
    {
      label: "Inventory Alert",
      value: `${lowStockCount} items`,
      icon: Boxes,
      color: "amber",
      note: lowStockCount > 0 ? "Items at or below reorder level" : "Stock healthy",
      direction: CircleDashed,
    },
  ];

  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Dashboard</h1>
          <p className="page-subtitle">Tech Bay Electronics • Billing & Inventory Overview</p>
        </div>
        <div className="heading-actions">
          <Button asChild className="bg-primary hover:bg-primary/90">
            <Link to="/invoices">
              <Plus className="mr-1 h-4 w-4" />
              New Delivery Note
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/accounts">
              <ArrowRightLeft className="mr-1 h-4 w-4" />
              Debit / Credit Entry
            </Link>
          </Button>
        </div>
      </div>

      {/* Metrics Grid */}
      <section className="metrics-grid" aria-label="Business metrics">
        {metrics.map(({ label, value, icon: Icon, color, note, direction: Direction }) => (
          <article className="metric" key={label}>
            <div className="metric-top">
              <span className="metric-label">{label}</span>
              <span className={`metric-icon ${color}`}>
                <Icon size={17} />
              </span>
            </div>
            <div className="metric-value font-mono font-bold text-foreground">{value}</div>
            <div className="metric-foot">
              <Direction size={11} />
              {note}
            </div>
          </article>
        ))}
      </section>

      {/* Two Columns: Quick Actions & Inventory Highlights */}
      <div className="overview-grid">
        <section className="data-panel">
          <div className="panel-heading">
            <div>
              <h2>Quick Actions & Workflows</h2>
              <p>Key operations for billing and store operations</p>
            </div>
          </div>
          <div className="setup-list">
            <div className="setup-item">
              <span className="step-circle current">1</span>
              <div>
                <strong>Issue Delivery Note & Invoice</strong>
                <p>Generate Tech Bay formatted delivery slip with instant print</p>
              </div>
              <Button asChild size="sm" variant="ghost">
                <Link to="/invoices">
                  Open Invoices <ChevronRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
            </div>
            <div className="setup-item">
              <span className="step-circle current">2</span>
              <div>
                <strong>Warehouse & Stock Catalog</strong>
                <p>{products.length} products monitored • Adjust quantities & restock</p>
              </div>
              <Button asChild size="sm" variant="ghost">
                <Link to="/inventory">
                  Manage Stock <ChevronRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
            </div>
            <div className="setup-item">
              <span className="step-circle current">3</span>
              <div>
                <strong>Amount Management & Accounts</strong>
                <p>Cash, Emirates NBD, customer ledgers, debit/credit vouchers</p>
              </div>
              <Button asChild size="sm" variant="ghost">
                <Link to="/accounts">
                  View Ledger <ChevronRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Low Stock Alert Panel */}
        <section className="data-panel">
          <div className="panel-heading">
            <div>
              <h2>Inventory Status</h2>
              <p>Warehouse catalog at a glance</p>
            </div>
            <Button asChild size="sm" variant="outline">
              <Link to="/inventory">All SKUs</Link>
            </Button>
          </div>
          <div className="divide-y text-xs">
            {products.slice(0, 4).map((p) => (
              <div key={p.id} className="py-2.5 flex items-center justify-between">
                <div>
                  <div className="font-semibold text-foreground">{p.name}</div>
                  <div className="text-muted-foreground">{p.sku} • {p.category}</div>
                </div>
                <div className="text-right">
                  <div className="font-bold">{p.stockQuantity} {p.unit}</div>
                  <span
                    className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                      p.stockQuantity <= p.minReorderLevel
                        ? "bg-amber-100 text-amber-800"
                        : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    {p.stockQuantity <= p.minReorderLevel ? "Low Stock" : "In Stock"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Recent Invoices Panel */}
      <section className="data-panel recent-panel mb-6">
        <div className="panel-heading">
          <div>
            <h2>Recent Delivery Notes & Invoices</h2>
            <p>Direct access to your customer billing vouchers</p>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link to="/invoices">View all ({invoices.length})</Link>
          </Button>
        </div>
        <div className="table-head">
          <span>INVOICE</span>
          <span>CUSTOMER</span>
          <span>DATE</span>
          <span>STATUS</span>
          <span>AMOUNT</span>
        </div>
        {invoices.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <FileText size={21} />
            </div>
            <h3>A clean slate.</h3>
            <p>No invoices have been created.</p>
          </div>
        ) : (
          <div className="divide-y text-sm">
            {invoices.slice(0, 5).map((inv) => (
              <div
                key={inv.id}
                className="grid grid-cols-5 items-center px-4 py-3 hover:bg-muted/20 transition-colors"
              >
                <div className="font-mono font-semibold text-primary">
                  <Link to="/invoices" className="hover:underline">
                    #{inv.invoiceNumber}
                  </Link>
                </div>
                <div className="font-medium truncate">{inv.customerName}</div>
                <div className="text-muted-foreground text-xs">{inv.invoiceDate}</div>
                <div>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                      inv.status === "paid"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {inv.status.toUpperCase()}
                  </span>
                </div>
                <div className="font-mono font-bold text-right">
                  {formatNumber(inv.totalOrderAmount)} {inv.currency || "AED"}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recent Ledger Transactions */}
      <section className="data-panel recent-panel">
        <div className="panel-heading">
          <div>
            <h2>Recent Debit & Credit Transactions</h2>
            <p>Amount management entries posted across accounts</p>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link to="/accounts">View Ledger ({transactions.length})</Link>
          </Button>
        </div>
        <div className="divide-y text-sm">
          {transactions.slice(0, 5).map((tx) => (
            <div
              key={tx.id}
              className="flex items-center justify-between px-4 py-3 hover:bg-muted/20 transition-colors"
            >
              <div>
                <div className="font-semibold text-xs text-foreground flex items-center gap-2">
                  <span>{tx.accountName}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] uppercase font-bold ${
                      tx.type === "debit"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-purple-100 text-purple-800"
                    }`}
                  >
                    {tx.type}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground mt-0.5 truncate max-w-md">
                  {tx.description}
                </div>
              </div>
              <div className="text-right">
                <div
                  className={`font-mono font-bold text-xs ${
                    tx.type === "debit" ? "text-emerald-600" : "text-purple-600"
                  }`}
                >
                  {tx.type === "debit" ? "+" : "-"}
                  {formatNumber(tx.amount)} AED
                </div>
                <div className="text-[11px] text-muted-foreground font-mono">{tx.date}</div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
