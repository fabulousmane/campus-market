import { afterEach, expect, it, vi } from "vitest";
import { InMemoryStore } from "../lib/store/memory-store";
import { defineCancelHoldContract } from "./contracts/cancel-hold.contract";

defineCancelHoldContract(() => new InMemoryStore());

it("does not release an expired hold", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2030-01-01T00:00:00.000Z"));

  try {
    const store = new InMemoryStore();
    const item = (await store.getItem("item-8"))!;

    await store.acquireHold(item.id, "expired-buyer");
    vi.setSystemTime(new Date("2030-01-01T00:15:00.000Z"));

    expect(await store.releaseHold(item.id, "expired-buyer")).toBe(false);
    expect(await store.getHold(item.id)).toBeNull();
  } finally {
    vi.useRealTimers();
  }
});

afterEach(() => {
  vi.useRealTimers();
});
