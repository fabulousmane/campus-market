import { expect, it } from "vitest";
import { itemStatus } from "../../lib/rules/browse";
import type { Store } from "../../lib/store/store";

export function defineCancelHoldContract(createStore: () => Store) {
  it("releases the active buyer's hold and makes the item available again", async () => {
    const store = createStore();
    const item = (await store.getItem("item-5"))!;
    const hold = await store.acquireHold(item.id, "buyer-cancel");

    expect(hold).not.toBeNull();
    expect(await store.releaseHold(item.id, "buyer-cancel")).toBe(true);
    expect(await store.getHold(item.id)).toBeNull();
    expect(itemStatus(item.sold, (await store.getHold(item.id))?.expiresAt ?? null, new Date()))
      .toBe("Listed");
    expect(await store.acquireHold(item.id, "next-buyer")).not.toBeNull();
  });

  it("does not allow a non-holder to release another buyer's active hold", async () => {
    const store = createStore();
    const item = (await store.getItem("item-6"))!;
    const hold = await store.acquireHold(item.id, "active-buyer");

    expect(hold).not.toBeNull();
    expect(await store.releaseHold(item.id, "different-buyer")).toBe(false);
    expect(await store.getHold(item.id)).toEqual(hold);
  });

  it("fails cleanly for a missing or expired hold", async () => {
    const store = createStore();
    const item = (await store.getItem("item-7"))!;

    expect(await store.releaseHold(item.id, "buyer-without-hold")).toBe(false);
    expect(await store.getHold(item.id)).toBeNull();
  });
}
