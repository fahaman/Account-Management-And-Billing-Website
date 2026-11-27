import React, { useState, useEffect } from "react";
import { Product, StockMovement } from "@/types/billing";
import { billingStorage } from "@/lib/billing-storage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Boxes,
  Plus,
  Search,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Package,
  History,
  Edit2,
  Trash2,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";

export function InventoryView() {
  const [products, setProducts] = useState<Product[]>(() => billingStorage.getProducts());
  const [movements, setMovements] = useState<StockMovement[]>(() => billingStorage.getStockMovements());
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [activeTab, setActiveTab] = useState<"items" | "history">("items");

  // Modal states
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isStockAdjustOpen, setIsStockAdjustOpen] = useState(false);
  const [adjustTargetProduct, setAdjustTargetProduct] = useState<Product | null>(null);
  const [adjustQty, setAdjustQty] = useState(1);
  const [adjustType, setAdjustType] = useState<"in" | "out">("in");
  const [adjustNotes, setAdjustNotes] = useState("");

  const refreshData = () => {
    setProducts(billingStorage.getProducts());
    setMovements(billingStorage.getStockMovements());
  };

  useEffect(() => {
    billingStorage.syncFromBackend().finally(() => {
      refreshData();
    });

    const handleUpdate = () => refreshData();
    window.addEventListener("billing_storage_update", handleUpdate);
    return () => window.removeEventListener("billing_storage_update", handleUpdate);
  }, []);

  const categories = Array.from(new Set(products.map((p) => p.category))).filter(Boolean);

  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase()) ||
      (p.description && p.description.toLowerCase().includes(search.toLowerCase()));
    const matchesCat = selectedCategory === "all" || p.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  const totalItemsCount = products.length;
  const totalUnitsInStock = products.reduce((acc, p) => acc + p.stockQuantity, 0);
  const inventoryCostValue = products.reduce((acc, p) => acc + p.stockQuantity * p.costPrice, 0);
  const inventoryRetailValue = products.reduce((acc, p) => acc + p.stockQuantity * p.sellingPrice, 0);
  const lowStockCount = products.filter((p) => p.stockQuantity <= p.minReorderLevel).length;

  const handleOpenAdd = () => {
    setEditingProduct({
      id: "prod-" + Date.now(),
      sku: "",
      name: "",
      description: "",
      category: "Electronics",
      unit: "pcs",
      costPrice: 0,
      sellingPrice: 0,
      stockQuantity: 10,
      minReorderLevel: 5,
      status: "in_stock",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    setIsProductModalOpen(true);
  };

  const handleOpenEdit = (p: Product) => {
    setEditingProduct({ ...p });
    setIsProductModalOpen(true);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    if (!editingProduct.name.trim() || !editingProduct.sku.trim()) {
      toast.error("Product name and SKU are required");
      return;
    }

    billingStorage.saveProduct(editingProduct);
    toast.success(`Product ${editingProduct.name} saved!`);
    setIsProductModalOpen(false);
    refreshData();
  };

  const handleDeleteProduct = (id: string, name: string, sku?: string) => {
    if (window.confirm(`Are you sure you want to delete ${name}?`)) {
      setProducts((prev) => prev.filter((p) => p.id !== id && p.sku !== id && (sku ? p.sku !== sku : true)));
      billingStorage.deleteProduct(id, sku);
      toast.success(`${name} deleted permanently from database`);
    }
  };

  const handleOpenAdjust = (p: Product) => {
    setAdjustTargetProduct(p);
    setAdjustQty(1);
    setAdjustType("in");
    setAdjustNotes("");
    setIsStockAdjustOpen(true);
  };

  const handleExecuteAdjust = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTargetProduct) return;
    const delta = adjustType === "in" ? Number(adjustQty) : -Number(adjustQty);

    billingStorage.adjustStock(
      adjustTargetProduct.id,
      delta,
      adjustType,
      adjustNotes || (adjustType === "in" ? "Manual Restock" : "Manual Stock Out")
    );

    toast.success(`Stock updated for ${adjustTargetProduct.name}`);
    setIsStockAdjustOpen(false);
    refreshData();
  };

  const formatNumber = (num: number) =>
    new Intl.NumberFormat("en-US", {
      minimumFractionDigits: num % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(num);

  return (
    <div className="inventory-page-root">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Inventory & Stock Management</h1>
          <p className="text-sm text-muted-foreground">
            Track product catalog, stock levels, reorder alerts and warehouse movements.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={handleOpenAdd} className="bg-primary hover:bg-primary/90">
            <Plus className="mr-2 h-4 w-4" />
            Add New Product
          </Button>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-label">Total SKUs</span>
            <Package className="h-4 w-4 text-primary" />
          </div>
          <div className="stat-val">{totalItemsCount} <span className="stat-unit">items</span></div>
          <div className="stat-desc">{totalUnitsInStock} total units in warehouse</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-label">Retail Value</span>
            <Boxes className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="stat-val text-emerald-600">{formatNumber(inventoryRetailValue)} <span className="stat-unit">AED</span></div>
          <div className="stat-desc">Cost base: {formatNumber(inventoryCostValue)} AED</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-label">Stock Health</span>
            <AlertTriangle className={`h-4 w-4 ${lowStockCount > 0 ? "text-amber-500" : "text-emerald-500"}`} />
          </div>
          <div className={`stat-val ${lowStockCount > 0 ? "text-amber-600" : "text-emerald-600"}`}>
            {lowStockCount} <span className="stat-unit">alerts</span>
          </div>
          <div className="stat-desc">{lowStockCount > 0 ? "Products at or below min reorder" : "All products well-stocked"}</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-label">Movements</span>
            <History className="h-4 w-4 text-blue-500" />
          </div>
          <div className="stat-val">{movements.length} <span className="stat-unit">logs</span></div>
          <div className="stat-desc">Dispatch and restock logs</div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex border-b mb-4">
        <button
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === "items"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
          onClick={() => setActiveTab("items")}
        >
          Product Catalog & Quantities
        </button>
        <button
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === "history"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
          onClick={() => setActiveTab("history")}
        >
          Stock Movement Log ({movements.length})
        </button>
      </div>

      {activeTab === "items" ? (
        <>
          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 bg-card rounded-lg border mb-4">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by SKU, item name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-9"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <select
                className="h-9 rounded-md border border-input bg-background px-3 py-1 text-xs"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                <option value="all">All Categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="border rounded-lg bg-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-muted/50 text-xs font-semibold text-muted-foreground uppercase border-b">
                  <tr>
                    <th className="px-4 py-3">SKU</th>
                    <th className="px-4 py-3">Product Name</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3 text-right">Cost</th>
                    <th className="px-4 py-3 text-right">Selling Price</th>
                    <th className="px-4 py-3 text-center">In Stock</th>
                    <th className="px-4 py-3 text-center">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center py-8 text-muted-foreground">
                        No products found in inventory.
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map((p) => (
                      <tr key={p.id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3 font-mono text-xs font-semibold text-primary">
                          {p.sku}
                        </td>
                        <td className="px-4 py-3 font-medium">
                          <div>{p.name}</div>
                          {p.description && (
                            <div className="text-xs text-muted-foreground truncate max-w-xs">
                              {p.description}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-secondary">
                            {p.category}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right text-muted-foreground font-mono">
                          {formatNumber(p.costPrice)} AED
                        </td>
                        <td className="px-4 py-3 text-right font-bold font-mono">
                          {formatNumber(p.sellingPrice)} AED
                        </td>
                        <td className="px-4 py-3 text-center font-bold">
                          <span className={`inline-block px-2.5 py-1 rounded text-xs ${
                            p.stockQuantity <= p.minReorderLevel
                              ? "bg-amber-100 text-amber-800 font-bold"
                              : "bg-emerald-50 text-emerald-700"
                          }`}>
                            {p.stockQuantity} {p.unit}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                              p.stockQuantity <= 0
                                ? "bg-red-100 text-red-800"
                                : p.stockQuantity <= p.minReorderLevel
                                ? "bg-amber-100 text-amber-800"
                                : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            {p.stockQuantity <= 0
                              ? "Out of Stock"
                              : p.stockQuantity <= p.minReorderLevel
                              ? "Low Stock"
                              : "In Stock"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-xs px-2"
                              onClick={() => handleOpenAdjust(p)}
                            >
                              <RotateCcw className="h-3 w-3 mr-1" />
                              Adjust
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => handleOpenEdit(p)}
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-destructive hover:bg-destructive/10"
                                onClick={() => handleDeleteProduct(p.id, p.name, p.sku)}
                              >
                              <Trash2 className="h-3.5 w-3.5" />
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
        </>
      ) : (
        /* Stock Movements Tab */
        <div className="border rounded-lg bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/50 text-xs font-semibold text-muted-foreground uppercase border-b">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3 text-right">Quantity</th>
                  <th className="px-4 py-3">Reference / Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {movements.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-muted-foreground">
                      No stock movements recorded yet.
                    </td>
                  </tr>
                ) : (
                  movements.map((m) => (
                    <tr key={m.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {new Date(m.date).toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-bold ${
                            m.type === "in"
                              ? "bg-emerald-100 text-emerald-800"
                              : m.type === "out"
                              ? "bg-red-100 text-red-800"
                              : "bg-blue-100 text-blue-800"
                          }`}
                        >
                          {m.type === "in" ? <ArrowDownRight className="h-3 w-3 mr-1 inline" /> : <ArrowUpRight className="h-3 w-3 mr-1 inline" />}
                          {m.type.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium">{m.productName}</td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{m.sku}</td>
                      <td className="px-4 py-3 text-right font-bold">
                        {m.type === "in" ? `+${m.quantity}` : `-${m.quantity}`}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {m.referenceId && <span className="font-semibold text-foreground mr-1">Inv #{m.referenceId}:</span>}
                        {m.notes}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Product Add/Edit Modal */}
      {isProductModalOpen && editingProduct && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-card border rounded-lg max-w-lg w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold mb-4">
              {editingProduct.id.startsWith("prod-") ? "Add New Inventory Item" : "Edit Item"}
            </h3>
            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>SKU / Item Code *</Label>
                  <Input
                    required
                    value={editingProduct.sku}
                    onChange={(e) => setEditingProduct({ ...editingProduct, sku: e.target.value })}
                    placeholder="e.g. IPH-18P-256"
                  />
                </div>
                <div>
                  <Label>Category</Label>
                  <Input
                    value={editingProduct.category}
                    onChange={(e) => setEditingProduct({ ...editingProduct, category: e.target.value })}
                    placeholder="e.g. Smartphones"
                  />
                </div>
              </div>

              <div>
                <Label>Product Name *</Label>
                <Input
                  required
                  value={editingProduct.name}
                  onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  placeholder="e.g. IPHONE 18 PRO 256GB"
                />
              </div>

              <div>
                <Label>Description / Specifications</Label>
                <Input
                  value={editingProduct.description || ""}
                  onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                  placeholder="e.g. 256GB Natural Titanium"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label>Cost Price (AED)</Label>
                  <Input
                    type="number"
                    min="0"
                    step="any"
                    value={editingProduct.costPrice}
                    onChange={(e) => setEditingProduct({ ...editingProduct, costPrice: Number(e.target.value) || 0 })}
                  />
                </div>
                <div>
                  <Label>Selling Price (AED)</Label>
                  <Input
                    type="number"
                    min="0"
                    step="any"
                    value={editingProduct.sellingPrice}
                    onChange={(e) => setEditingProduct({ ...editingProduct, sellingPrice: Number(e.target.value) || 0 })}
                  />
                </div>
                <div>
                  <Label>Unit of Measure</Label>
                  <Input
                    value={editingProduct.unit}
                    onChange={(e) => setEditingProduct({ ...editingProduct, unit: e.target.value })}
                    placeholder="pcs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Stock Quantity</Label>
                  <Input
                    type="number"
                    min="0"
                    value={editingProduct.stockQuantity}
                    onChange={(e) => setEditingProduct({ ...editingProduct, stockQuantity: Number(e.target.value) || 0 })}
                  />
                </div>
                <div>
                  <Label>Min Reorder Alert Threshold</Label>
                  <Input
                    type="number"
                    min="0"
                    value={editingProduct.minReorderLevel}
                    onChange={(e) => setEditingProduct({ ...editingProduct, minReorderLevel: Number(e.target.value) || 0 })}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t">
                <Button type="button" variant="outline" onClick={() => setIsProductModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  Save Item
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stock Adjust Modal */}
      {isStockAdjustOpen && adjustTargetProduct && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-card border rounded-lg max-w-md w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold mb-2">Adjust Stock Quantity</h3>
            <p className="text-xs text-muted-foreground mb-4">
              Adjusting stock for <strong className="text-foreground">{adjustTargetProduct.name}</strong> (Current: {adjustTargetProduct.stockQuantity} {adjustTargetProduct.unit})
            </p>
            <form onSubmit={handleExecuteAdjust} className="space-y-4">
              <div>
                <Label>Action Type</Label>
                <div className="grid grid-cols-2 gap-2 mt-1">
                  <button
                    type="button"
                    onClick={() => setAdjustType("in")}
                    className={`py-2 text-xs font-semibold rounded border ${
                      adjustType === "in"
                        ? "bg-emerald-600 text-white border-emerald-600"
                        : "bg-secondary text-secondary-foreground"
                    }`}
                  >
                    + Stock In (Restock/Receipt)
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdjustType("out")}
                    className={`py-2 text-xs font-semibold rounded border ${
                      adjustType === "out"
                        ? "bg-red-600 text-white border-red-600"
                        : "bg-secondary text-secondary-foreground"
                    }`}
                  >
                    - Stock Out (Dispatch/Damage)
                  </button>
                </div>
              </div>

              <div>
                <Label>Quantity to {adjustType === "in" ? "Add" : "Deduct"}</Label>
                <Input
                  type="number"
                  min="1"
                  required
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(Math.max(1, Number(e.target.value) || 1))}
                />
              </div>

              <div>
                <Label>Reason / Reference Notes</Label>
                <Input
                  value={adjustNotes}
                  onChange={(e) => setAdjustNotes(e.target.value)}
                  placeholder="e.g. Warehouse shipment arrived, damaged box, physical audit count..."
                />
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t">
                <Button type="button" variant="outline" onClick={() => setIsStockAdjustOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" className={adjustType === "in" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-red-600 hover:bg-red-700 text-white"}>
                  Confirm Adjustment
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
