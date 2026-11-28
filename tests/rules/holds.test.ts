import { describe, expect, it } from "vitest";
import { holdAcquisitionResult, holdIssue, isLiveHold } from "../../lib/rules/holds";
import type { Item } from "../../lib/store/store";

const now = new Date("2030-01-01T00:00:00.000Z");
const item: Item = {
  id: "item-hold-test",
  title: "Test notebook",
  priceNaira: 2500,
  sellerId: "seller-test",
  sellerName: "Demo Seller",
  sellerContact: "000-000-0001",
  sold: false
};

describe("hold rules", () => {
  it("allows an eligible buyer to hold an available item", () => {
    expect(holdIssue(item, "buyer-test")).toBeNull();
  });

  it("rejects a seller's own item and already-sold items", () => {
    expect(holdIssue(item, item.sellerId)?.code).toBe("CANNOT_HOLD_OWN");
    expect(holdIssue({ ...item, sold: true }, "buyer-test")?.code).toBe("ITEM_SOLD");
  });

  it("treats the exact expiry instant as expired and the preceding instant as live", () => {
    expect(isLiveHold({ holderId: "buyer-test", expiresAt: now.toISOString() }, now)).toBe(false);
    expect(isLiveHold({
      holderId: "buyer-test",
      expiresAt: new Date(now.getTime() + 1).toISOString()
    }, now)).toBe(true);
  });

  it("returns the same hold to its owner and ALREADY_HELD to a different buyer", () => {
    const hold = {
      holderId: "buyer-test",
      expiresAt: new Date(now.getTime() + 900_000).toISOString()
    };

    expect(holdAcquisitionResult(item, "buyer-test", hold, now)).toEqual({ ok: true, hold });
    expect(holdAcquisitionResult(item, "other-buyer", null, now)).toEqual({
      ok: false,
      error: {
        code: "ALREADY_HELD",
        message: expect.any(String)
      }
    });
  });
});
