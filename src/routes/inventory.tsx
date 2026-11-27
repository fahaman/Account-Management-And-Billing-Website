import { createFileRoute } from "@tanstack/react-router";
import { InventoryView } from "@/features/inventory/inventory-view";

export const Route = createFileRoute("/inventory")({
  head: () => ({
    meta: [
      { title: "Inventory & Warehouse — Delivery Invoice" },
      {
        name: "description",
        content: "Track stock quantities, product catalogue, costs, reorder levels and stock movements.",
      },
    ],
  }),
  component: InventoryPage,
});

function InventoryPage() {
  return <InventoryView />;
}
