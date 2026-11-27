import React, { useState, useEffect } from "react";
import { Account, AccountType, Transaction } from "@/types/billing";
import { billingStorage } from "@/lib/billing-storage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Wallet,
  Landmark,
  ArrowDownLeft,
  ArrowUpRight,
  Plus,
  Search,
  Users,
  Briefcase,
  Layers,
  ArrowRightLeft,
  Trash2,
  Edit3,
  TrendingDown,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";

export function AccountsView() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "debit" | "credit">("all");

  // Modal states
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);

  // New Transaction Form State
  const [txAccountId, setTxAccountId] = useState("");
  const [txType, setTxType] = useState<"debit" | "credit">("debit");
  const [txAmount, setTxAmount] = useState<number>(0);
  const [txDate, setTxDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [txCategory, setTxCategory] = useState("Customer Payment");
  const [txRefId, setTxRefId] = useState("");
  const [txDescription, setTxDescription] = useState("");

  // New Account Form State
  const [newAccName, setNewAccName] = useState("");
  const [newAccType, setNewAccType] = useState<AccountType>("bank");
  const [newAccBank, setNewAccBank] = useState("");
  const [newAccNumber, setNewAccNumber] = useState("");
  const [newAccOpening, setNewAccOpening] = useState(0);
  const [newAccDesc, setNewAccDesc] = useState("");

  const refreshData = () => {
    const accs = billingStorage.getAccounts();
    const txs = billingStorage.getTransactions();
    setAccounts(accs);
    setTransactions(txs);
    if (accs.length > 0 && !txAccountId) {
      setTxAccountId(accs[0].id);
    }
  };

  useEffect(() => {
    // Initial fetch from backend if running
    billingStorage.syncFromBackend().finally(() => {
      refreshData();
    });

    const handleStorageUpdate = () => refreshData();
    window.addEventListener("billing_storage_update", handleStorageUpdate);
    return () => window.removeEventListener("billing_storage_update", handleStorageUpdate);
  }, []);

  const selectedAccount = accounts.find((a) => a.id === selectedAccountId);

  const filteredTransactions = transactions.filter((tx) => {
    const matchesAccount = selectedAccountId === "all" || tx.accountId === selectedAccountId;
    const matchesType = typeFilter === "all" || tx.type === typeFilter;
    const matchesSearch =
      tx.description.toLowerCase().includes(search.toLowerCase()) ||
      tx.category.toLowerCase().includes(search.toLowerCase()) ||
      (tx.referenceId && tx.referenceId.toLowerCase().includes(search.toLowerCase()));

    return matchesAccount && matchesType && matchesSearch;
  });

  // Financial Stats
  const totalCash = accounts
    .filter((a) => a.type === "cash")
    .reduce((sum, a) => sum + a.currentBalance, 0);

  const totalBank = accounts
    .filter((a) => a.type === "bank")
    .reduce((sum, a) => sum + a.currentBalance, 0);

  const totalReceivables = accounts
    .filter((a) => a.type === "customer")
    .reduce((sum, a) => sum + Math.max(0, a.currentBalance), 0);

  const totalExpenses = accounts
    .filter((a) => a.type === "expense")
    .reduce((sum, a) => sum + a.currentBalance, 0);

  const handleCreateAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAccName.trim()) {
      toast.error("Account name is required");
      return;
    }

    const newAcc: Account = {
      id: "acc-" + Date.now(),
      name: newAccName.trim(),
      type: newAccType,
      bankName: newAccBank.trim(),
      accountNumber: newAccNumber.trim(),
      currency: "AED",
      openingBalance: Number(newAccOpening) || 0,
      currentBalance: Number(newAccOpening) || 0,
      description: newAccDesc.trim(),
      createdAt: new Date().toISOString(),
    };

    billingStorage.saveAccount(newAcc);

    // If opening balance > 0, automatically post an initial opening transaction
    if (newAcc.openingBalance > 0) {
      billingStorage.addTransaction({
        accountId: newAcc.id,
        accountName: newAcc.name,
        date: new Date().toISOString().split("T")[0],
        type: newAcc.type === "expense" ? "debit" : "debit",
        amount: newAcc.openingBalance,
        category: "Opening Balance",
        referenceType: "manual",
        description: `Opening balance for ${newAcc.name}`,
      });
    }

    toast.success(`Account "${newAcc.name}" created and synced to database!`);
    setIsAccountModalOpen(false);
    setNewAccName("");
    setNewAccBank("");
    setNewAccNumber("");
    setNewAccOpening(0);
    setNewAccDesc("");
    refreshData();
  };

  const handleUpdateAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAccount || !editingAccount.name.trim()) {
      toast.error("Account name is required");
      return;
    }

    billingStorage.saveAccount(editingAccount);
    toast.success(`Account "${editingAccount.name}" updated!`);
    setEditingAccount(null);
    refreshData();
  };

  const handleDeleteAccount = (id: string, name: string) => {
    if (
      window.confirm(
        `Are you sure you want to delete account "${name}"? All related transaction records for this account will also be removed.`
      )
    ) {
      setAccounts((prev) => prev.filter((a) => a.id !== id && (a as any).accountId !== id));
      setTransactions((prev) => prev.filter((t) => t.accountId !== id));
      billingStorage.deleteAccount(id);
      if (selectedAccountId === id) {
        setSelectedAccountId("all");
      }
      toast.success(`Account "${name}" deleted instantly from database`);
    }
  };

  const handleCreateTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    if (txAmount <= 0) {
      toast.error("Please enter an amount greater than 0");
      return;
    }
    const acc = accounts.find((a) => a.id === txAccountId);
    if (!acc) {
      toast.error("Please select an account");
      return;
    }

    billingStorage.addTransaction({
      accountId: acc.id,
      accountName: acc.name,
      date: txDate,
      type: txType,
      amount: Number(txAmount),
      category: txCategory,
      referenceType: txRefId ? "invoice" : "manual",
      referenceId: txRefId,
      description: txDescription || `${txType.toUpperCase()} entry in ${acc.name}`,
    });

    toast.success(`${txType === "debit" ? "Debit" : "Credit"} of ${new Intl.NumberFormat().format(txAmount)} AED recorded and synced!`);
    setIsTxModalOpen(false);
    setTxAmount(0);
    setTxDescription("");
    setTxRefId("");
    refreshData();
  };

  const handleDeleteTx = (id: string) => {
    if (window.confirm("Are you sure you want to delete this transaction entry? Account balance will be restored.")) {
      setTransactions((prev) => prev.filter((t) => t.id !== id));
      billingStorage.deleteTransaction(id);
      toast.success("Transaction entry deleted instantly and balance restored");
      refreshData();
    }
  };

  const formatNumber = (num: number) =>
    new Intl.NumberFormat("en-US", {
      minimumFractionDigits: num % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(num || 0);

  const getAccountIcon = (type: AccountType) => {
    switch (type) {
      case "cash":
        return <Wallet className="h-4 w-4 text-emerald-500" />;
      case "bank":
        return <Landmark className="h-4 w-4 text-blue-500" />;
      case "customer":
        return <Users className="h-4 w-4 text-purple-500" />;
      case "expense":
        return <TrendingDown className="h-4 w-4 text-amber-500" />;
      default:
        return <Briefcase className="h-4 w-4 text-gray-500" />;
    }
  };

  return (
    <div className="accounts-page-root">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Amount Management & Ledger</h1>
          <p className="text-sm text-muted-foreground">
            Manage your real cash, banks, and customer ledgers separately with real-time database updates.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setIsAccountModalOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Account
          </Button>
          <Button
            onClick={() => {
              if (accounts.length === 0) {
                toast.error("Please add at least one account before recording transactions.");
                setIsAccountModalOpen(true);
                return;
              }
              setIsTxModalOpen(true);
            }}
            className="bg-primary hover:bg-primary/90"
          >
            <ArrowRightLeft className="mr-2 h-4 w-4" />
            New Debit / Credit Entry
          </Button>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-label">Cash on Hand</span>
            <Wallet className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="stat-val text-emerald-600">{formatNumber(totalCash)} <span className="stat-unit">AED</span></div>
          <div className="stat-desc">Cash counter & showroom drawer</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-label">Bank Balances</span>
            <Landmark className="h-4 w-4 text-blue-500" />
          </div>
          <div className="stat-val text-blue-600">{formatNumber(totalBank)} <span className="stat-unit">AED</span></div>
          <div className="stat-desc">Corporate operating bank accounts</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-label">Customer Receivables</span>
            <Users className="h-4 w-4 text-purple-500" />
          </div>
          <div className="stat-val text-purple-600">{formatNumber(totalReceivables)} <span className="stat-unit">AED</span></div>
          <div className="stat-desc">Due from credit clients</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-label">Freight & Expenses</span>
            <TrendingDown className="h-4 w-4 text-amber-500" />
          </div>
          <div className="stat-val text-amber-600">{formatNumber(totalExpenses)} <span className="stat-unit">AED</span></div>
          <div className="stat-desc">Logistics & operational costs</div>
        </div>
      </div>

      {/* Account Selector Cards (Separated View) */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Select Account to Manage Separately
          </h2>
          {selectedAccountId !== "all" && (
            <button
              onClick={() => setSelectedAccountId("all")}
              className="text-xs text-primary hover:underline font-medium"
            >
              Show Unified Ledger (All Accounts)
            </button>
          )}
        </div>

        {accounts.length === 0 ? (
          <div className="p-8 text-center bg-card border rounded-lg border-dashed">
            <Wallet className="mx-auto h-8 w-8 text-muted-foreground mb-2" />
            <h3 className="font-semibold text-foreground">No accounts created yet</h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto mb-4">
              Add your physical cash drawer, bank accounts (e.g. Emirates NBD, ADCB), or customer ledgers to start managing your debits and credits.
            </p>
            <Button size="sm" onClick={() => setIsAccountModalOpen(true)}>
              <Plus className="mr-1 h-3.5 w-3.5" />
              Add Your First Account
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
            {/* All Accounts Card */}
            <div
              onClick={() => setSelectedAccountId("all")}
              className={`p-3 rounded-lg border cursor-pointer transition-all ${
                selectedAccountId === "all"
                  ? "border-primary bg-primary/5 ring-1 ring-primary shadow-xs"
                  : "bg-card hover:border-muted-foreground/30"
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-semibold text-muted-foreground">UNIFIED</span>
                <Layers className="h-4 w-4 text-primary" />
              </div>
              <div className="font-bold text-sm truncate">All Accounts</div>
              <div className="text-xs text-muted-foreground mt-1">
                {transactions.length} total ledger entries
              </div>
            </div>

            {/* Individual Account Cards */}
            {accounts.map((acc) => (
              <div
                key={acc.id}
                onClick={() => setSelectedAccountId(acc.id)}
                className={`p-3 rounded-lg border cursor-pointer transition-all relative group ${
                  selectedAccountId === acc.id
                    ? "border-primary bg-primary/5 ring-1 ring-primary shadow-xs"
                    : "bg-card hover:border-muted-foreground/30"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs uppercase font-semibold text-muted-foreground">
                    {acc.type}
                  </span>
                  {getAccountIcon(acc.type)}
                </div>
                <div className="font-bold text-sm truncate" title={acc.name}>
                  {acc.name}
                </div>
                <div className="text-sm font-mono font-bold mt-1 text-foreground">
                  {formatNumber(acc.currentBalance)} {acc.currency}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Account Statement Banner (when a specific account is chosen) */}
      {selectedAccount && (
        <div className="p-4 rounded-lg border bg-card mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-md bg-secondary">{getAccountIcon(selectedAccount.type)}</span>
              <h2 className="text-lg font-bold">{selectedAccount.name}</h2>
              <span className="text-xs uppercase px-2 py-0.5 rounded bg-secondary font-semibold">
                {selectedAccount.type}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {selectedAccount.bankName && `Bank: ${selectedAccount.bankName} • `}
              {selectedAccount.accountNumber && `A/C #: ${selectedAccount.accountNumber} • `}
              {selectedAccount.description || "Account ledger statement"}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right mr-2">
              <div className="text-xs text-muted-foreground">Current Available Balance</div>
              <div className="text-xl font-bold font-mono text-primary">
                {formatNumber(selectedAccount.currentBalance)} {selectedAccount.currency}
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditingAccount({ ...selectedAccount })}
              title="Edit account details"
            >
              <Edit3 className="mr-1 h-3.5 w-3.5" />
              Edit Account
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="text-destructive hover:bg-destructive/10 h-8 w-8"
              onClick={() => handleDeleteAccount(selectedAccount.id, selectedAccount.name)}
              title="Delete account"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 bg-card rounded-lg border mb-4">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search description, reference, category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            className="h-9 rounded-md border border-input bg-background px-3 py-1 text-xs"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as any)}
          >
            <option value="all">All Entries (Debit & Credit)</option>
            <option value="debit">Debit Only (Inflow / Dr)</option>
            <option value="credit">Credit Only (Outflow / Cr)</option>
          </select>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="border rounded-lg bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/50 text-xs font-semibold text-muted-foreground uppercase border-b">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Account</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Category / Reference</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3 text-right">Debit (Dr)</th>
                <th className="px-4 py-3 text-right">Credit (Cr)</th>
                <th className="px-4 py-3 text-right">Running Balance</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-8 text-muted-foreground">
                    No transactions recorded for this view.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 text-xs text-muted-foreground font-mono">
                      {tx.date}
                    </td>
                    <td className="px-4 py-3 font-medium text-xs">
                      {tx.accountName}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-bold ${
                          tx.type === "debit"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-purple-100 text-purple-800"
                        }`}
                      >
                        {tx.type === "debit" ? (
                          <ArrowDownLeft className="h-3 w-3 mr-1 inline" />
                        ) : (
                          <ArrowUpRight className="h-3 w-3 mr-1 inline" />
                        )}
                        {tx.type.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-xs font-semibold">{tx.category}</div>
                      {tx.referenceId && (
                        <div className="text-xs text-muted-foreground font-mono">
                          Ref: #{tx.referenceId}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground max-w-xs truncate">
                      {tx.description}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-emerald-600">
                      {tx.type === "debit" ? `${formatNumber(tx.amount)} AED` : "—"}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-purple-600">
                      {tx.type === "credit" ? `${formatNumber(tx.amount)} AED` : "—"}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold">
                      {tx.runningBalance !== undefined ? `${formatNumber(tx.runningBalance)} AED` : "—"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                        onClick={() => handleDeleteTx(tx.id)}
                        title="Delete transaction entry"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Transaction Modal */}
      {isTxModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-card border rounded-lg max-w-lg w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold mb-4">Record Debit / Credit Entry</h3>
            <form onSubmit={handleCreateTransaction} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Target Account *</Label>
                  <select
                    className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs mt-1"
                    value={txAccountId}
                    onChange={(e) => setTxAccountId(e.target.value)}
                  >
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.type.toUpperCase()})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <Label>Transaction Type *</Label>
                  <div className="grid grid-cols-2 gap-2 mt-1">
                    <button
                      type="button"
                      onClick={() => setTxType("debit")}
                      className={`py-1.5 text-xs font-semibold rounded border ${
                        txType === "debit"
                          ? "bg-emerald-600 text-white border-emerald-600"
                          : "bg-secondary text-secondary-foreground"
                      }`}
                    >
                      Debit (Dr / Inflow)
                    </button>
                    <button
                      type="button"
                      onClick={() => setTxType("credit")}
                      className={`py-1.5 text-xs font-semibold rounded border ${
                        txType === "credit"
                          ? "bg-purple-600 text-white border-purple-600"
                          : "bg-secondary text-secondary-foreground"
                      }`}
                    >
                      Credit (Cr / Outflow)
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Amount (AED) *</Label>
                  <Input
                    type="number"
                    min="0.01"
                    step="any"
                    required
                    value={txAmount || ""}
                    onChange={(e) => setTxAmount(Number(e.target.value) || 0)}
                    placeholder="e.g. 5000"
                  />
                </div>
                <div>
                  <Label>Date *</Label>
                  <Input
                    type="date"
                    required
                    value={txDate}
                    onChange={(e) => setTxDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Category</Label>
                  <select
                    className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs mt-1"
                    value={txCategory}
                    onChange={(e) => setTxCategory(e.target.value)}
                  >
                    <option value="Customer Payment">Customer Payment</option>
                    <option value="Sales Revenue">Sales Revenue</option>
                    <option value="Air Freight">Air Freight / Logistics</option>
                    <option value="Supplier Payment">Supplier Payment</option>
                    <option value="Office Expense">Office Expense</option>
                    <option value="Capital / Deposit">Capital / Deposit</option>
                    <option value="Transfer">Account Transfer</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <Label>Reference ID (Optional)</Label>
                  <Input
                    value={txRefId}
                    onChange={(e) => setTxRefId(e.target.value)}
                    placeholder="e.g. Inv #178318"
                  />
                </div>
              </div>

              <div>
                <Label>Description / Narration</Label>
                <Input
                  value={txDescription}
                  onChange={(e) => setTxDescription(e.target.value)}
                  placeholder="e.g. Payment received from client"
                />
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t">
                <Button type="button" variant="outline" onClick={() => setIsTxModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" className={txType === "debit" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-purple-600 hover:bg-purple-700"}>
                  Post {txType.toUpperCase()} Entry
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Account Modal */}
      {isAccountModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-card border rounded-lg max-w-md w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold mb-4">Create New Ledger Account</h3>
            <form onSubmit={handleCreateAccount} className="space-y-4">
              <div>
                <Label>Account Name *</Label>
                <Input
                  required
                  value={newAccName}
                  onChange={(e) => setNewAccName(e.target.value)}
                  placeholder="e.g. Emirates NBD Current A/C or Cash Counter"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Account Type</Label>
                  <select
                    className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs mt-1"
                    value={newAccType}
                    onChange={(e) => setNewAccType(e.target.value as any)}
                  >
                    <option value="bank">Bank Account</option>
                    <option value="cash">Cash Account</option>
                    <option value="customer">Customer Ledger</option>
                    <option value="supplier">Supplier Ledger</option>
                    <option value="expense">Expense Account</option>
                    <option value="revenue">Revenue Account</option>
                  </select>
                </div>
                <div>
                  <Label>Opening Balance (AED)</Label>
                  <Input
                    type="number"
                    min="0"
                    step="any"
                    value={newAccOpening}
                    onChange={(e) => setNewAccOpening(Number(e.target.value) || 0)}
                  />
                </div>
              </div>

              {newAccType === "bank" && (
                <>
                  <div>
                    <Label>Bank Name</Label>
                    <Input
                      value={newAccBank}
                      onChange={(e) => setNewAccBank(e.target.value)}
                      placeholder="e.g. Emirates NBD, ADCB, Mashreq"
                    />
                  </div>
                  <div>
                    <Label>Account / IBAN Number</Label>
                    <Input
                      value={newAccNumber}
                      onChange={(e) => setNewAccNumber(e.target.value)}
                      placeholder="e.g. AE240260000..."
                    />
                  </div>
                </>
              )}

              <div>
                <Label>Description / Notes</Label>
                <Input
                  value={newAccDesc}
                  onChange={(e) => setNewAccDesc(e.target.value)}
                  placeholder="e.g. Corporate operating account"
                />
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t">
                <Button type="button" variant="outline" onClick={() => setIsAccountModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  Save Account to Database
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Account Modal */}
      {editingAccount && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-card border rounded-lg max-w-md w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold mb-4">Edit Account Details</h3>
            <form onSubmit={handleUpdateAccount} className="space-y-4">
              <div>
                <Label>Account Name *</Label>
                <Input
                  required
                  value={editingAccount.name}
                  onChange={(e) => setEditingAccount({ ...editingAccount, name: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Account Type</Label>
                  <select
                    className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs mt-1"
                    value={editingAccount.type}
                    onChange={(e) => setEditingAccount({ ...editingAccount, type: e.target.value as any })}
                  >
                    <option value="bank">Bank Account</option>
                    <option value="cash">Cash Account</option>
                    <option value="customer">Customer Ledger</option>
                    <option value="supplier">Supplier Ledger</option>
                    <option value="expense">Expense Account</option>
                    <option value="revenue">Revenue Account</option>
                  </select>
                </div>
                <div>
                  <Label>Current Balance (AED)</Label>
                  <Input
                    type="number"
                    step="any"
                    value={editingAccount.currentBalance}
                    onChange={(e) => setEditingAccount({ ...editingAccount, currentBalance: Number(e.target.value) || 0 })}
                  />
                </div>
              </div>

              {editingAccount.type === "bank" && (
                <>
                  <div>
                    <Label>Bank Name</Label>
                    <Input
                      value={editingAccount.bankName || ""}
                      onChange={(e) => setEditingAccount({ ...editingAccount, bankName: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Account / IBAN Number</Label>
                    <Input
                      value={editingAccount.accountNumber || ""}
                      onChange={(e) => setEditingAccount({ ...editingAccount, accountNumber: e.target.value })}
                    />
                  </div>
                </>
              )}

              <div>
                <Label>Description / Notes</Label>
                <Input
                  value={editingAccount.description || ""}
                  onChange={(e) => setEditingAccount({ ...editingAccount, description: e.target.value })}
                />
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t">
                <Button type="button" variant="outline" onClick={() => setEditingAccount(null)}>
                  Cancel
                </Button>
                <Button type="submit">
                  Update Account in Database
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
