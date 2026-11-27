import { describe, expect, it } from "vitest";
import { emptySettings, saveSettings, settingsSchema } from "./settings";

describe("Business settings", () => {
  it("requires a business name before saving", () => {
    expect(settingsSchema.safeParse(emptySettings).success).toBe(false);
    expect(
      settingsSchema.safeParse({ ...emptySettings, businessName: "Delivery Invoice" }).success,
    ).toBe(true);
  });
  it("validates optional GSTIN instead of accepting arbitrary identifiers", () => {
    const valid = { ...emptySettings, businessName: "Delivery Invoice", gstin: "27AAPFU0939F1ZV" };
    expect(settingsSchema.safeParse(valid).success).toBe(true);
    expect(settingsSchema.safeParse({ ...valid, gstin: "invalid" }).success).toBe(false);
  });
  it("never claims to save without an external API connection", async () => {
    await expect(
      saveSettings({ ...emptySettings, businessName: "Delivery Invoice" }),
    ).rejects.toThrow("Your changes have not been saved");
  });
});
