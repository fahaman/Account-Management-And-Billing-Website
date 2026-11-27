import { createFileRoute, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { SettingsForm } from "@/features/settings/settings-form";
import { settingsQuery } from "@/features/settings/settings";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Business settings — Delivery Invoice" },
      {
        name: "description",
        content:
          "Manage your business profile, GST details, bank information and invoice preferences in Delivery Invoice.",
      },
      { property: "og:title", content: "Business settings — Delivery Invoice" },
      {
        property: "og:description",
        content: "Business profile, tax details and invoice preferences for your organization.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(settingsQuery),
  component: SettingsForm,
  pendingComponent: () => <div className="form-loading">Loading business settings…</div>,
  errorComponent: SettingsError,
  notFoundComponent: () => <div className="form-loading">Business settings not found.</div>,
});
function SettingsError({ error }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="empty-state" role="alert">
      <h1>Business settings could not be loaded</h1>
      <p>{error instanceof Error ? error.message : String(error)}</p>
      <Button className="mt-5" onClick={() => router.invalidate()}>
        Try again
      </Button>
    </div>
  );
}
