import { describe, expect, it } from "vitest";
import {
  confirmIssue,
  editItemIssue,
  markSoldIssue,
  removeItemIssue
} from "../../lib/rules/item-actions";
import type { Item, ItemHold } from "../../lib/store/store";

const item: Item = {
  id: "item-rule-test",
  title: "Demo item",
  priceNaira: 2500,
  sellerId: "seller-id",
  sellerName: "Demo Seller",
  sellerContact: "000-000-0001",
  sold: false
};
const now = new Date("2030-01-01T00:00:00.000Z");
const liveHold: ItemHold = {
  holderId: "buyer-id",
  expiresAt: new Date(now.getTime() + 900_000).toISOString()
};

describe("item action rules", () => {
  it("allows seller sold actions and rejects other users without changing an item", () => {
    expect(markSoldIssue(item, item.sellerId)).toBeNull();
    expect(markSoldIssue(item, "other-user")).toMatchObject({ code: "NOT_SELLER" });
    expect(item.sold).toBe(false);
  });

  it("requires the live hold owner to confirm and does not change hold expiry", () => {
    expect(confirmIssue(item, liveHold, liveHold.holderId, now)).toBeNull();
    expect(confirmIssue(item, null, "other-buyer", now)).toMatchObject({
      code: "NOT_HOLDER"
    });
    expect(confirmIssue(item, liveHold, "other-buyer", now)).toMatchObject({
      code: "NOT_HOLDER"
    });
    expect(confirmIssue(item, {
      ...liveHold,
      expiresAt: now.toISOString()
    }, liveHold.holderId, now)).toMatchObject({ code: "HOLD_EXPIRED" });
    expect(liveHold.expiresAt).toBe(new Date(now.getTime() + 900_000).toISOString());
  });

  it("allows seller edits/removal only for their own unsold item", () => {
    expect(editItemIssue(item, item.sellerId)).toBeNull();
    expect(removeItemIssue(item, item.sellerId)).toBeNull();
    expect(editItemIssue(item, "other-user")).toMatchObject({ code: "NOT_SELLER" });
    expect(removeItemIssue(item, "other-user")).toMatchObject({ code: "NOT_SELLER" });
    expect(editItemIssue({ ...item, sold: true }, item.sellerId)).toMatchObject({
      code: "ITEM_SOLD"
    });
    expect(removeItemIssue({ ...item, sold: true }, item.sellerId)).toMatchObject({
      code: "ITEM_SOLD"
    });
  });
});
