import { describe, expect, it } from "vitest";
import { itemStatus, projectItem } from "../../lib/rules/browse";
import type { Item } from "../../lib/store/store";

const item: Item = {
  id: "item-test",
  title: "Test notebook",
  priceNaira: 2500,
  sellerId: "seller-test",
  sellerName: "Demo Seller",
  sellerContact: "000-000-0001",
  sold: false
};

describe("browse rules", () => {
  it("derives Sold before any hold and never persists a Held status", () => {
    expect(itemStatus(true, new Date("2030-01-01T00:15:00.000Z"), new Date("2030-01-01T00:00:00.000Z"))).toBe("Sold");
    expect(itemStatus(false, new Date("2030-01-01T00:15:00.000Z"), new Date("2030-01-01T00:00:00.000Z"))).toBe("Held");
    expect(itemStatus(false, new Date("2030-01-01T00:00:00.000Z"), new Date("2030-01-01T00:00:00.000Z"))).toBe("Listed");
    expect(itemStatus(false, null, new Date("2030-01-01T00:00:00.000Z"))).toBe("Listed");
    expect(item).not.toHaveProperty("status");
  });

  it("omits contacts for an unrelated reader and includes them for the seller or live holder", () => {
    const now = new Date("2030-01-01T00:00:00.000Z");
    const heldItem = { ...item, expiresAt: new Date("2030-01-01T00:15:00.000Z").toISOString(), holderId: "buyer-test" };
    const publicView = projectItem(heldItem, { viewerId: "other-test", now });
    const sellerView = projectItem(heldItem, { viewerId: "seller-test", now });
    const holderView = projectItem(heldItem, { viewerId: "buyer-test", now });

    expect(publicView).not.toHaveProperty("sellerContact");
    expect(sellerView.sellerContact).toBe(item.sellerContact);
    expect(holderView.sellerContact).toBe(item.sellerContact);
  });

  it("does not expose expired-holder contacts", () => {
    const expiredItem = { ...item, expiresAt: new Date("2030-01-01T00:00:00.000Z").toISOString(), holderId: "buyer-test" };

    expect(projectItem(expiredItem, {
      viewerId: "buyer-test",
      now: new Date("2030-01-01T00:00:00.000Z")
    })).not.toHaveProperty("sellerContact");
  });
});
