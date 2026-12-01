import { expect, it } from "vitest";
import { projectItem } from "../../lib/rules/browse";
import type { Item, Store } from "../../lib/store/store";

interface ItemActionStore extends Store {
  markItemSold(itemId: string): Promise<Item | null>;
  confirmBuyer(itemId: string, buyerId: string): Promise<Item | null>;
  updateItem(
    itemId: string,
    changes: Pick<Item, "title" | "priceNaira">
  ): Promise<Item | null>;
  removeItem(itemId: string): Promise<boolean>;
}

export function defineItemActionsContract(createStore: () => ItemActionStore) {
  it("marks an item sold idempotently and rejects new holds", async () => {
    const store = createStore();
    const item = (await store.getItem("item-1"))!;

    expect(await store.markItemSold(item.id)).toMatchObject({ sold: true });
    expect(await store.markItemSold(item.id)).toMatchObject({ sold: true });
    expect(await store.acquireHold(item.id, "new-buyer")).toBeNull();
  });

  it("updates and removes an unsold item, but blocks both actions once sold", async () => {
    const store = createStore();
    const editable = (await store.getItem("item-2"))!;
    const updated = await store.updateItem(editable.id, {
      title: "Updated lamp",
      priceNaira: 7500
    });

    expect(updated).toMatchObject({ title: "Updated lamp", priceNaira: 7500 });
    expect(await store.removeItem(editable.id)).toBe(true);
    expect(await store.getItem(editable.id)).toBeNull();

    const sold = (await store.markItemSold("item-3"))!;
    expect(sold.sold).toBe(true);
    expect(await store.updateItem(sold.id, {
      title: "Cannot change",
      priceNaira: 1000
    })).toBeNull();
    expect(await store.removeItem(sold.id)).toBe(false);
    expect(await store.getItem(sold.id)).toMatchObject({
      title: "Scientific calculator",
      sold: true
    });
  });

  it("records buyer confirmation without extending or replacing the live hold", async () => {
    const store = createStore();
    const item = (await store.getItem("item-4"))!;
    const hold = await store.acquireHold(item.id, "confirmed-buyer");

    expect(hold).not.toBeNull();
    const confirmed = await store.confirmBuyer(item.id, "confirmed-buyer");

    expect(confirmed).toMatchObject({ confirmedBuyerId: "confirmed-buyer" });
    expect(await store.getHold(item.id)).toEqual(hold);
    expect(await store.confirmBuyer(item.id, "confirmed-buyer")).toMatchObject({
      confirmedBuyerId: "confirmed-buyer"
    });
  });

  it("starts each demo wallet at ₦10,000 and debits exactly once for a successful purchase", async () => {
    const store = createStore();
    const buyerId = "wallet-buyer";
    const item = (await store.getItem("item-2"))!;

    expect(await store.getWalletBalance(buyerId)).toBe(10_000);
    expect(await store.acquireHold(item.id, buyerId)).not.toBeNull();
    const first = await store.completePurchase(item.id, buyerId);

    expect(first).toMatchObject({
      status: "completed",
      balanceNaira: 4_000,
      item: { sold: true, confirmedBuyerId: buyerId }
    });
    expect(await store.getWalletBalance(buyerId)).toBe(4_000);
    expect(await store.getHold(item.id)).toBeNull();
    expect(await store.completePurchase(item.id, buyerId)).toMatchObject({
      status: "completed",
      balanceNaira: 4_000
    });
    expect(await store.getWalletBalance(buyerId)).toBe(4_000);
  });

  it("leaves an unaffordable item and active hold unchanged", async () => {
    const store = createStore();
    const buyerId = "wallet-buyer";
    const item = (await store.getItem("item-4"))!;
    const hold = await store.acquireHold(item.id, buyerId);

    expect(hold).not.toBeNull();
    expect(await store.completePurchase(item.id, buyerId)).toEqual({
      status: "insufficient_funds",
      balanceNaira: 10_000,
      priceNaira: 12_000
    });
    expect(await store.getWalletBalance(buyerId)).toBe(10_000);
    expect(await store.getItem(item.id)).toMatchObject({ sold: false });
    expect(await store.getHold(item.id)).toEqual(hold);
  });

  it("atomically prevents two simultaneous purchases from overdrawing one demo wallet", async () => {
    const store = createStore();
    const buyerId = "wallet-race-buyer";

    expect(await store.acquireHold("item-1", buyerId)).not.toBeNull();
    expect(await store.acquireHold("item-2", buyerId)).not.toBeNull();
    const results = await Promise.all([
      store.completePurchase("item-1", buyerId),
      store.completePurchase("item-2", buyerId)
    ]);

    expect(results.filter((result) => result.status === "completed")).toHaveLength(1);
    expect(results.filter((result) => result.status === "insufficient_funds")).toHaveLength(1);
    expect(await store.getWalletBalance(buyerId)).toBe(5_500);
  });

  it("projects contact only for the seller or live holder", async () => {
    const store = createStore();
    const item = (await store.getItem("item-5"))!;
    const hold = await store.acquireHold(item.id, "current-holder");
    const currentItem = { ...item, ...hold };
    const now = new Date();

    expect(projectItem(currentItem, { now }).sellerContact).toBeUndefined();
    expect(projectItem(currentItem, { now, viewerId: "third-party" }).sellerContact)
      .toBeUndefined();
    expect(projectItem(currentItem, { now, viewerId: item.sellerId }).sellerContact)
      .toBe(item.sellerContact);
    expect(projectItem(currentItem, { now, viewerId: "current-holder" }).sellerContact)
      .toBe(item.sellerContact);
  });
}
