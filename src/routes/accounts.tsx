import { createFileRoute } from "@tanstack/react-router";
import { AccountsView } from "@/features/accounts/accounts-view";

export const Route = createFileRoute("/accounts")({
  head: () => ({
    meta: [
      { title: "Amount Management & Accounts — Delivery Invoice" },
      {
        name: "description",
        content: "Manage cash, bank, receivables and expense accounts with debit and credit ledger.",
      },
    ],
  }),
  component: AccountsPage,
});

function AccountsPage() {
  return <AccountsView />;
}
