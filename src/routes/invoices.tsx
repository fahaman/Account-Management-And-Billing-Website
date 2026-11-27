import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { InvoicesList } from "@/features/invoices/invoices-list";
import { DeliveryNoteInvoice } from "@/features/invoices/delivery-note-invoice";
import { InvoiceEditor } from "@/features/invoices/invoice-editor";
import { Invoice } from "@/types/billing";

export const Route = createFileRoute("/invoices")({
  head: () => ({
    meta: [
      { title: "Delivery Notes & Invoices — Tech Bay" },
      {
        name: "description",
        content: "Create, print and manage delivery notes and invoices with exact Tech Bay slip layout.",
      },
    ],
  }),
  component: InvoicesPage,
});

function InvoicesPage() {
  const [viewMode, setViewMode] = useState<"list" | "view" | "edit" | "new">("list");
  const [activeInvoice, setActiveInvoice] = useState<Invoice | null>(null);

  const handleSelectInvoice = (invoice: Invoice) => {
    setActiveInvoice(invoice);
    setViewMode("view");
  };

  const handleEditInvoice = (invoice: Invoice) => {
    setActiveInvoice(invoice);
    setViewMode("edit");
  };

  const handleCreateNew = () => {
    setActiveInvoice(null);
    setViewMode("new");
  };

  const handleSaved = (saved: Invoice) => {
    setActiveInvoice(saved);
    setViewMode("view");
  };

  return (
    <div className="invoices-page-container">
      {viewMode === "list" && (
        <InvoicesList
          onSelectInvoice={handleSelectInvoice}
          onEditInvoice={handleEditInvoice}
          onCreateNew={handleCreateNew}
        />
      )}

      {viewMode === "view" && activeInvoice && (
        <DeliveryNoteInvoice
          invoice={activeInvoice}
          onBack={() => setViewMode("list")}
          onEdit={() => setViewMode("edit")}
        />
      )}

      {(viewMode === "new" || (viewMode === "edit" && activeInvoice)) && (
        <InvoiceEditor
          initialInvoice={activeInvoice || undefined}
          onSaved={handleSaved}
          onCancel={() => setViewMode(activeInvoice ? "view" : "list")}
        />
      )}
    </div>
  );
}
