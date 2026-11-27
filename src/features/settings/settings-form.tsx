import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  Building2,
  Check,
  FileText,
  ImagePlus,
  Landmark,
  Loader2,
  Save,
  Settings2,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  apiUrl,
  emptySettings,
  saveSettings,
  settingsQuery,
  settingsSchema,
  type BusinessSettings,
} from "./settings";

const tabs = [
  { id: "business", label: "Business profile", icon: Building2 },
  { id: "invoice", label: "Invoice preferences", icon: FileText },
  { id: "bank", label: "Bank details", icon: Landmark },
  { id: "terms", label: "Terms & footer", icon: Settings2 },
] as const;
type Tab = (typeof tabs)[number]["id"];
export function SettingsForm() {
  const { data } = useSuspenseQuery(settingsQuery);
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>("business");
  const upload = useRef<HTMLInputElement>(null);
  const {
    register,
    handleSubmit,
    watch,
    reset,
    setValue,
    formState: { errors, isDirty },
  } = useForm<BusinessSettings>({
    resolver: zodResolver(settingsSchema),
    defaultValues: data ?? emptySettings,
  });
  const values = watch();
  const mutation = useMutation({
    mutationFn: saveSettings,
    onSuccess: (saved) => {
      if (!saved) return;
      queryClient.setQueryData(settingsQuery.queryKey, saved);
      reset(saved);
      toast.success("Business settings saved");
    },
    onError: (error) => toast.error(error.message),
  });
  const field = (
    name: keyof BusinessSettings,
    label: string,
    placeholder = "",
    full = false,
    type = "text",
  ) => (
    <div className={`form-field ${full ? "full" : ""}`} key={name}>
      <label htmlFor={name}>
        {label}
        {["businessName", "invoicePrefix"].includes(name) && <span className="required"> *</span>}
      </label>
      <Input
        id={name}
        type={type}
        placeholder={placeholder}
        {...register(name, name === "defaultTax" ? { valueAsNumber: true } : {})}
        aria-invalid={Boolean(errors[name])}
        aria-describedby={errors[name] ? `${name}-error` : undefined}
      />
      {errors[name] && (
        <span id={`${name}-error`} className="field-error">
          {errors[name]?.message}
        </span>
      )}
    </div>
  );
  const invalid = () => {
    const first = Object.keys(errors)[0];
    if (first && ["invoicePrefix", "defaultTax", "currency"].includes(first)) setTab("invoice");
    else if (first && ["bankName", "ifsc", "accountNumber", "accountName"].includes(first))
      setTab("bank");
    else if (first && ["terms", "footer"].includes(first)) setTab("terms");
    else setTab("business");
    toast.error("Please check the highlighted fields.");
  };
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Business settings</h1>
          <p className="page-subtitle">Your business details, on every invoice.</p>
        </div>
        <Button
          form="settings-form"
          type="submit"
          disabled={mutation.isPending || !isDirty || !apiUrl}
        >
          <Save />
          {mutation.isPending ? "Saving…" : "Save changes"}
        </Button>
      </div>
      {!apiUrl && (
        <div className="connection-notice" role="status">
          <AlertCircle size={16} />
          <span>Server not connected. Your changes cannot be saved yet.</span>
        </div>
      )}
      <div className="settings-tabs" role="tablist" aria-label="Business settings sections">
        {tabs.map(({ id, label, icon: Icon }) => (
          <Button
            key={id}
            id={`tab-${id}`}
            type="button"
            role="tab"
            aria-selected={tab === id}
            aria-controls={`panel-${id}`}
            variant="ghost"
            onClick={() => setTab(id)}
          >
            <Icon />
            {label}
          </Button>
        ))}
      </div>
      <div className="settings-layout">
        <form id="settings-form" onSubmit={handleSubmit((v) => mutation.mutate(v), invalid)}>
          <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
            {tab === "business" && (
              <>
                <section className="form-section">
                  <h2 className="section-title">Business identity</h2>
                  <div className="logo-row">
                    <div className="logo-preview">
                      {values.logo ? (
                        <img src={values.logo} alt="Business logo" />
                      ) : (
                        <Building2 size={25} />
                      )}
                    </div>
                    <div className="logo-controls">
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => upload.current?.click()}
                        >
                          <ImagePlus />
                          Upload logo
                        </Button>
                        {values.logo && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label="Remove logo"
                            onClick={() => setValue("logo", "", { shouldDirty: true })}
                          >
                            <Trash2 />
                          </Button>
                        )}
                      </div>
                      <p>PNG or JPG · up to 2 MB</p>
                      <input
                        ref={upload}
                        className="hidden"
                        type="file"
                        accept="image/png,image/jpeg"
                        aria-label="Upload business logo"
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          if (!file) return;
                          if (
                            !["image/png", "image/jpeg"].includes(file.type) ||
                            file.size > 2 * 1024 * 1024
                          ) {
                            toast.error("Choose a PNG or JPG image under 2 MB.");
                            event.target.value = "";
                            return;
                          }
                          const reader = new FileReader();
                          reader.onload = () => {
                            if (typeof reader.result === "string")
                              setValue("logo", reader.result, { shouldDirty: true });
                          };
                          reader.onerror = () => toast.error("The logo could not be read.");
                          reader.readAsDataURL(file);
                          event.target.value = "";
                        }}
                      />
                    </div>
                  </div>
                  <div className="field-grid">
                    {field("businessName", "Business name", "Your registered business name", true)}
                    {field("email", "Email address", "business@example.com", false, "email")}
                    {field("phone", "Phone number", "+91", false, "tel")}
                    {field("gstin", "GSTIN", "15-character GST identification number", true)}
                  </div>
                </section>
                <section className="form-section">
                  <h2 className="section-title">Business address</h2>
                  <div className="field-grid">
                    <div className="form-field full">
                      <label htmlFor="address">Street address</label>
                      <Textarea
                        id="address"
                        placeholder="Building, street and area"
                        {...register("address")}
                      />
                    </div>
                    {field("city", "City", "City")}
                    {field("state", "State / region", "State")}
                    {field("postalCode", "Postal code", "Postal code")}
                  </div>
                </section>
              </>
            )}
            {tab === "invoice" && (
              <section className="form-section">
                <h2 className="section-title">Invoice defaults</h2>
                <div className="field-grid">
                  {field("invoicePrefix", "Invoice prefix", "INV")}
                  {field("defaultTax", "Default tax (%)", "0", false, "number")}
                  <div className="form-field full">
                    <label htmlFor="currency">Currency</label>
                    <select id="currency" {...register("currency")}>
                      <option value="AED">AED — UAE Dirham (AED)</option>
                      <option value="USD">USD — US Dollar ($)</option>
                      <option value="INR">INR — Indian Rupee (₹)</option>
                      <option value="SAR">SAR — Saudi Riyal (SAR)</option>
                      <option value="EUR">EUR — Euro (€)</option>
                      <option value="GBP">GBP — British Pound (£)</option>
                    </select>
                  </div>
                </div>
              </section>
            )}
            {tab === "bank" && (
              <section className="form-section">
                <h2 className="section-title">Bank account</h2>
                <div className="field-grid">
                  {field("bankName", "Bank name", "Bank name", true)}
                  {field("accountName", "Account holder name", "Registered account holder", true)}
                  {field("accountNumber", "Account number", "Account number")}
                  {field("ifsc", "IFSC code", "e.g. SBIN0001234")}
                </div>
              </section>
            )}
            {tab === "terms" && (
              <section className="form-section">
                <h2 className="section-title">Terms & footer</h2>
                <div className="field-grid">
                  <div className="form-field full">
                    <label htmlFor="terms">Terms and conditions</label>
                    <Textarea
                      id="terms"
                      placeholder="Payment terms and conditions"
                      {...register("terms")}
                    />
                    {errors.terms && <span className="field-error">{errors.terms.message}</span>}
                  </div>
                  <div className="form-field full">
                    <label htmlFor="footer">Invoice footer</label>
                    <Textarea
                      id="footer"
                      placeholder="A note at the bottom of your invoices"
                      {...register("footer")}
                    />
                    {errors.footer && <span className="field-error">{errors.footer.message}</span>}
                  </div>
                </div>
              </section>
            )}
          </div>
          <div className="settings-form-footer">
            <span>
              {isDirty
                ? "Unsaved changes"
                : data
                  ? "All changes saved"
                  : "Business profile not configured"}
            </span>
            <div>
              <Button
                type="button"
                variant="outline"
                disabled={!isDirty || mutation.isPending}
                onClick={() => {
                  reset(data ?? emptySettings);
                  toast.info("Changes discarded");
                }}
              >
                Discard
              </Button>
              <Button type="submit" disabled={mutation.isPending || !isDirty || !apiUrl}>
                {mutation.isPending ? <Loader2 className="animate-spin" /> : <Check />}Save changes
              </Button>
            </div>
          </div>
        </form>
        <aside className="settings-preview-column">
          <div className="invoice-preview">
            <div className="preview-caption">
              <span>INVOICE PREVIEW</span>
              <span>Sample · not issued</span>
            </div>
            <div className="document-top">
              <div>
                {values.logo && (
                  <img className="document-logo" src={values.logo} alt="Invoice business logo" />
                )}
                <h3>{values.businessName || "Your business name"}</h3>
                <p>{values.address || "Business address"}</p>
                <p>{[values.city, values.state, values.postalCode].filter(Boolean).join(", ")}</p>
                {values.gstin && <p>GSTIN: {values.gstin}</p>}
                {values.email && <p>{values.email}</p>}
                {values.phone && <p>{values.phone}</p>}
              </div>
              <div className="document-invoice-label">
                TAX INVOICE<span>{values.invoicePrefix || "INV"}-0001</span>
              </div>
            </div>
            <div className="document-to">
              BILL TO<strong>Customer name</strong>Customer billing address
            </div>
            <div className="document-table-head">
              <span>ITEM / DESCRIPTION</span>
              <span>QTY</span>
              <span>AMOUNT</span>
            </div>
            <div className="document-table-empty" />
            <div className="document-totals">
              <div>
                <span>Subtotal</span>
                <span>—</span>
              </div>
              <div>
                <span>Tax ({Number.isFinite(values.defaultTax) ? values.defaultTax : 0}%)</span>
                <span>—</span>
              </div>
              <div className="document-total">
                <span>Total ({values.currency})</span>
                <span>—</span>
              </div>
            </div>
            {(values.bankName || values.accountNumber) && (
              <div className="document-bottom">
                {values.bankName}
                {values.accountName && ` · ${values.accountName}`}
                <br />
                {values.accountNumber}
                {values.ifsc && ` · IFSC: ${values.ifsc}`}
              </div>
            )}
            {values.terms && <div className="document-bottom">{values.terms}</div>}
            <div className="document-bottom">{values.footer || "Thank you for your business."}</div>
          </div>
          <p className="preview-footnote">Unsaved preview</p>
        </aside>
      </div>
    </>
  );
}
