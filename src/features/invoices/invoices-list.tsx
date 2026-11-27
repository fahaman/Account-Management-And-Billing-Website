import React, { useState, useEffect } from "react";
import { Invoice } from "@/types/billing";
import { billingStorage } from "@/lib/billing-storage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  FileText,
  Plus,
  Search,
  Printer,
  Trash2,
  Edit,
  Eye,
  CheckCircle,
  Clock,
  FileCheck,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";

interface InvoicesListProps {
  onSelectInvoice: (invoice: Invoice) => void;
  onEditInvoice: (invoice: Invoice) => void;
  onCreateNew: () => void;
}

export function InvoicesList({
  onSelectInvoice,
  onEditInvoice,
  onCreateNew,
}: InvoicesListProps) {
  const [invoices, setInvoices] = useState<Invoice[]>(() => billingStorage.getInvoices());
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const refreshList = () => {
    setInvoices(billingStorage.getInvoices());
  };

  useEffect(() => {
    billingStorage.syncFromBackend().finally(() => {
      refreshList();
    });

    const handleUpdate = () => refreshList();
    window.addEventListener("billing_storage_update", handleUpdate);
    return () => window.removeEventListener("billing_storage_update", handleUpdate);
  }, []);

  const handleDelete = (id: string, invNum: string) => {
    if (window.confirm(`Are you sure you want to delete Invoice #${invNum}?`)) {
      setInvoices((prev) => prev.filter((inv) => inv.id !== id && inv.invoiceNumber !== invNum));
      billingStorage.deleteInvoice(id);
      toast.success(`Invoice #${invNum} deleted instantly from database`);
    }
  };

  const filteredInvoices = invoices.filter((inv) => {
    const matchesSearch =
      inv.invoiceNumber.toLowerCase().includes(search.toLowerCase()) ||
      inv.customerName.toLowerCase().includes(search.toLowerCase()) ||
      inv.items.some((it) => it.description.toLowerCase().includes(search.toLowerCase()));

    const matchesStatus = statusFilter === "all" || inv.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalInvoiced = invoices.reduce((acc, inv) => acc + inv.totalOrderAmount, 0);
  const paidInvoices = invoices.filter((i) => i.status === "paid");
  const totalPaid = paidInvoices.reduce((acc, inv) => acc + inv.totalOrderAmount, 0);
  const totalPending = totalInvoiced - totalPaid;

  const formatNumber = (num: number) =>
    new Intl.NumberFormat("en-US", {
      minimumFractionDigits: num % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(num);

  return (
    <div className="invoices-list-page">
      {/* Page Title & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Delivery Notes & Invoices</h1>
          <p className="text-sm text-muted-foreground">
            Manage, generate and print delivery notes and sales invoices.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={onCreateNew} className="bg-primary hover:bg-primary/90 text-primary-foreground">
            <Plus className="mr-2 h-4 w-4" />
            Create Delivery Note
          </Button>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-label">Total Invoiced</span>
            <FileText className="h-4 w-4 text-primary" />
          </div>
          <div className="stat-val">{formatNumber(totalInvoiced)} <span className="stat-unit">AED</span></div>
          <div className="stat-desc">{invoices.length} delivery vouchers created</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-label">Collected / Paid</span>
            <CheckCircle className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="stat-val text-emerald-600">{formatNumber(totalPaid)} <span className="stat-unit">AED</span></div>
          <div className="stat-desc">{paidInvoices.length} paid orders</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-label">Pending Balance</span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <div className="stat-val text-amber-600">{formatNumber(totalPending)} <span className="stat-unit">AED</span></div>
          <div className="stat-desc">Customer credit outstanding</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-label">Average Order</span>
            <TrendingUp className="h-4 w-4 text-blue-500" />
          </div>
          <div className="stat-val">
            {invoices.length > 0 ? formatNumber(Math.round(totalInvoiced / invoices.length)) : 0} <span className="stat-unit">AED</span>
          </div>
          <div className="stat-desc">Per delivery note</div>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 bg-card rounded-lg border mb-4">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search invoice #, customer, item..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            className="h-9 rounded-md border border-input bg-background px-3 py-1 text-xs"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
            <option value="draft">Draft</option>
          </select>
        </div>
      </div>

      {/* Invoices Table */}
      <div className="border rounded-lg bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/50 text-xs font-semibold text-muted-foreground uppercase border-b">
              <tr>
                <th className="px-4 py-3">Invoice #</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Customer / TO</th>
                <th className="px-4 py-3">Primary Item</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-muted-foreground">
                    No delivery notes or invoices found.
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 font-semibold text-foreground">
                      <button
                        onClick={() => onSelectInvoice(inv)}
                        className="hover:underline text-primary text-left"
                      >
                        #{inv.invoiceNumber}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{inv.invoiceDate}</td>
                    <td className="px-4 py-3 font-medium">
                      <div>{inv.customerName}</div>
                      {inv.customerId && inv.customerId !== inv.customerName && (
                        <div className="text-xs text-muted-foreground">ID: {inv.customerId}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {inv.items[0]?.description || "No items"}
                      {inv.items.length > 1 && ` (+${inv.items.length - 1} more)`}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-secondary text-secondary-foreground">
                        {inv.shippingMethod || "AIR BORNE"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-bold">
                      {formatNumber(inv.totalOrderAmount)} {inv.currency || "AED"}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          inv.status === "paid"
                            ? "bg-emerald-100 text-emerald-800"
                            : inv.status === "pending"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {inv.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          title="View / Print Delivery Note"
                          onClick={() => onSelectInvoice(inv)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          title="Edit"
                          onClick={() => onEditInvoice(inv)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:bg-destructive/10"
                          title="Delete"
                          onClick={() => handleDelete(inv.id, inv.invoiceNumber)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
