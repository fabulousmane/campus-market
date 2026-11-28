import { afterEach, describe, expect, it, vi } from "vitest";
import { InMemoryStore } from "../lib/store/memory-store";
import { defineHoldContract } from "./contracts/hold.contract";

describe("in-memory hold contract", () => {
  defineHoldContract(() => new InMemoryStore());

  it("expires exactly at 15 minutes and allows a new buyer to acquire", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2030-01-01T00:00:00.000Z"));

    try {
      const store = new InMemoryStore();
      const item = (await store.listItems())[1];
      const firstHold = await store.acquireHold(item.id, "first-buyer");

      expect(firstHold).not.toBeNull();
      expect(await store.getHold(item.id)).toEqual(firstHold);
      vi.setSystemTime(new Date("2030-01-01T00:14:59.999Z"));
      expect(await store.getHold(item.id)).toEqual(firstHold);
      expect(await store.acquireHold(item.id, "last-second-buyer")).toBeNull();
      vi.setSystemTime(new Date("2030-01-01T00:15:00.000Z"));
      expect(await store.getHold(item.id)).toBeNull();
      expect(await store.acquireHold(item.id, "next-buyer")).not.toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});

afterEach(() => {
  vi.useRealTimers();
});
