import { z } from "zod";
import { queryOptions } from "@tanstack/react-query";

export const settingsSchema = z.object({
  businessName: z.string().trim().min(1, "Business name is required").max(120),
  email: z.union([z.literal(""), z.email("Enter a valid email")]),
  phone: z.string().max(25),
  address: z.string().max(500),
  city: z.string().max(80),
  state: z.string().max(80),
  postalCode: z.string().max(12),
  gstin: z
    .string()
    .trim()
    .refine(
      (v) => !v || /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v),
      "Enter a valid 15-character GSTIN",
    ),
  currency: z.enum(["INR", "USD", "EUR", "GBP", "AED", "SAR"]),
  invoicePrefix: z
    .string()
    .trim()
    .min(1, "Invoice prefix is required")
    .max(12)
    .regex(/^[A-Z0-9-]+$/, "Use uppercase letters, numbers or hyphens"),
  defaultTax: z.number().min(0, "Tax cannot be negative").max(100, "Tax cannot exceed 100%"),
  bankName: z.string().max(120),
  accountName: z.string().max(120),
  accountNumber: z.string().max(34),
  ifsc: z
    .string()
    .trim()
    .refine((v) => !v || /^[A-Z]{4}0[A-Z0-9]{6}$/.test(v), "Enter a valid IFSC code"),
  terms: z.string().max(2000),
  footer: z.string().max(300),
  logo: z.string().max(3000000),
});
export type BusinessSettings = z.infer<typeof settingsSchema>;
export const emptySettings: BusinessSettings = {
  businessName: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  postalCode: "",
  gstin: "",
  currency: "AED",
  invoicePrefix: "INV",
  defaultTax: 0,
  bankName: "",
  accountName: "",
  accountNumber: "",
  ifsc: "",
  terms: "",
  footer: "",
  logo: "",
};
export const apiUrl =
  (import.meta.env["VITE_BILLING_API_URL"] as string | undefined)?.replace(/\/$/, "") ?? "";

async function requestSettings(
  method: "GET" | "PUT",
  data?: BusinessSettings,
): Promise<BusinessSettings | null> {
  if (!apiUrl) {
    if (method === "GET") return null;
    throw new Error("Server not connected. Your changes have not been saved.");
  }
  const response = await fetch(`${apiUrl}/settings`, {
    method,
    headers: { "Content-Type": "application/json" },
    ...(data ? { body: JSON.stringify(data) } : {}),
    signal: AbortSignal.timeout(15000),
  });
  const result: unknown = await response.json();
  const envelope = z
    .object({ success: z.boolean(), data: z.unknown().optional(), message: z.string().optional() })
    .parse(result);
  if (!response.ok || !envelope.success)
    throw new Error(envelope.message || "Business settings could not be saved. Please try again.");
  if (envelope.data === null && method === "GET") return null;
  return settingsSchema.parse(envelope.data);
}
export const settingsQuery = queryOptions({
  queryKey: ["business-settings"],
  queryFn: () => requestSettings("GET"),
  staleTime: 60000,
  retry: 1,
});
export const saveSettings = (data: BusinessSettings) =>
  requestSettings("PUT", settingsSchema.parse(data));
