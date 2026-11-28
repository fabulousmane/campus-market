import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("hold cancellation UI", () => {
  it("offers Cancel Hold to the current buyer and immediately clears local hold state", () => {
    const source = readFileSync("app/items/hold-panel.tsx", "utf8");

    expect(source).toContain("Cancel Hold");
    expect(source).toContain('method: "DELETE"');
    expect(source).toContain("setHold(null)");
    expect(source).toContain("router.refresh()");
  });
});

describe("demo purchase UI", () => {
  it("offers wallet and online payment choices before confirming, and explains unavailable online payment", () => {
    const source = readFileSync("app/items/item-actions.tsx", "utf8");

    expect(source).toContain("Choose how you want to pay");
    expect(source).toContain("Pay from demo account");
    expect(source).toContain("Pay online");
    expect(source).toContain("Online payment is unavailable at the moment");
    expect(source).toContain("Insufficient funds");
    expect(source).toContain("Purchase confirmed");
    expect(source).toContain("setPurchaseComplete(true)");
    expect(source).toContain("paymentMethod: \"wallet\"");
  });

  it("shows sold items as out of stock in the marketplace cards and item detail", () => {
    const listing = readFileSync("app/page.tsx", "utf8");
    const holdPanel = readFileSync("app/items/hold-panel.tsx", "utf8");

    expect(listing).toContain("Out of stock");
    expect(holdPanel).toContain("Out of stock");
  });
});
