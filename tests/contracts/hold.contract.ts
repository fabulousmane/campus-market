import { expect, it } from "vitest";
import { holdAcquisitionResult } from "../../lib/rules/holds";
import type { Item } from "../../lib/store/store";
import type { Store } from "../../lib/store/store";

interface HoldRecord {
  holderId: string;
  expiresAt: string;
}

interface HoldStore extends Store {
  getItem(itemId: string): Promise<Item | null>;
  getHold(itemId: string): Promise<HoldRecord | null>;
  acquireHold(itemId: string, holderId: string): Promise<HoldRecord | null>;
}

export function defineHoldContract(createStore: () => HoldStore) {
  const itemIds = new Set<string>();

  it("atomically selects one winner from 50 simultaneous buyers", async () => {
    const store = createStore();
    const item = (await store.listItems())[1];
    itemIds.add(item.id);
    const attempts = await Promise.all(
      Array.from({ length: 50 }, (_, index) => store.acquireHold(item.id, `buyer-${index}`))
    );
    const successes = attempts.filter((hold) => hold !== null);
    const failureEnvelopes = attempts
      .map((hold, index) => holdAcquisitionResult(item, `buyer-${index}`, hold, new Date()))
      .filter((result) => !result.ok)
      .map((result) => ({ error: result.error }));

    expect(successes).toHaveLength(1);
    expect(failureEnvelopes).toHaveLength(49);
    expect(failureEnvelopes.every((envelope) => (
      Object.keys(envelope).join(",") === "error" &&
      envelope.error.code === "ALREADY_HELD" &&
      Object.keys(envelope.error).sort().join(",") === "code,message" &&
      typeof envelope.error.message === "string"
    ))).toBe(true);

    const winner = attempts.find((hold) => hold !== null)!;
    expect(await store.getLastHold(item.id)).toEqual(winner);
    expect(await store.getItem(item.id)).not.toHaveProperty("status");
    expect(new Date(winner.expiresAt).getTime() - Date.now()).toBeGreaterThan(899_000);
    expect(new Date(winner.expiresAt).getTime() - Date.now()).toBeLessThanOrEqual(900_000);
  });

  it("returns the original expiry to the same holder on a retry", async () => {
    const store = createStore();
    const item = (await store.listItems())[1];
    itemIds.add(item.id);
    const first = await store.acquireHold(item.id, "same-buyer");
    const retry = await store.acquireHold(item.id, "same-buyer");

    expect(first).not.toBeNull();
    expect(retry).toEqual(first);
  });

  return itemIds;
}
