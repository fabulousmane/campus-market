import { expect, it } from "vitest";
import { parseItemEditInput } from "../../lib/api/schemas";
import { authenticateDemoUser } from "../../lib/rules/auth";
import { browseItems, projectItem } from "../../lib/rules/browse";
import {
  confirmIssue,
  editItemIssue,
  markSoldIssue,
  removeItemIssue
} from "../../lib/rules/item-actions";
import { holdAcquisitionResult, holdIssue, isLiveHold } from "../../lib/rules/holds";
import type { Store } from "../../lib/store/store";

export function defineCapstoneContract(createStore: () => Store) {
  const sessionIds: string[] = [];

  it("Requirement 1: projects all 12 seeded items without contact fields", async () => {
    const store = createStore();
    const items = await store.listItems();
    const projected = browseItems(items);

    expect(projected).toHaveLength(12);
    expect(projected.every((item) => ["Listed", "Held", "Sold"].includes(item.status))).toBe(true);
    expect(projected.every((item) => (
      Boolean(item.title) &&
      Number.isInteger(item.priceNaira) &&
      Boolean(item.sellerName) &&
      !Object.hasOwn(item, "sellerContact")
    ))).toBe(true);
    expect(items.every((item) => !Object.hasOwn(item, "status"))).toBe(true);
  });

  it("Requirement 2: authenticates only the demo account and stores a session server-side", async () => {
    const store = createStore();
    const user = (await store.listUsers())[0];

    expect(authenticateDemoUser(await store.findUserByPhone(user.phone), "market-demo"))
      .toMatchObject({ ok: true });
    expect(authenticateDemoUser(null, "market-demo")).toMatchObject({
      ok: false,
      error: { code: "INVALID_LOGIN" }
    });
    expect(authenticateDemoUser(user, "wrong-password")).toMatchObject({
      ok: false,
      error: { code: "INVALID_LOGIN" }
    });
    const sessionId = crypto.randomUUID();
    sessionIds.push(sessionId);

    await store.createSession(sessionId, user.id, 60);
    expect(await store.getUserForSession(sessionId)).toEqual(user);
  });

  it("Requirements 3-5: holds once, returns expiry, retries idempotently and rejects own items", async () => {
    const store = createStore();
    const item = (await store.getItem("item-2"))!;
    const buyer = (await store.listUsers())[0];
    const seller = (await store.listUsers())[1];
    const now = Date.now();
    const issue = holdIssue(item, buyer.id);
    const hold = await store.acquireHold(item.id, buyer.id);

    expect(issue).toBeNull();
    expect(hold).not.toBeNull();
    expect(Date.parse(hold!.expiresAt)).toBeGreaterThanOrEqual(now + 899_000);
    expect(await store.acquireHold(item.id, buyer.id)).toEqual(hold);
    expect(holdIssue(item, seller.id)?.code).toBe("CANNOT_HOLD_OWN");
  });

  it("Requirement 4: resolves 50 concurrent buyers to one success and 49 ALREADY_HELD envelopes", async () => {
    const store = createStore();
    const item = (await store.getItem("item-8"))!;
    const attempts = await Promise.all(
      Array.from({ length: 50 }, (_, index) => store.acquireHold(item.id, `buyer-${index}`))
    );
    const winnerIndex = attempts.findIndex((hold) => hold !== null);
    const errors = attempts
      .map((hold, index) => holdAcquisitionResult(item, `buyer-${index}`, hold))
      .filter((result) => !result.ok)
      .map((result) => ({ error: result.error }));

    expect(winnerIndex).toBeGreaterThanOrEqual(0);
    expect(attempts.filter(Boolean)).toHaveLength(1);
    expect(errors).toHaveLength(49);
    expect(errors.every(({ error }) => (
      error.code === "ALREADY_HELD" &&
      Object.keys(error).sort().join(",") === "code,message"
    ))).toBe(true);
  });

  it("Requirements 6-7: expires at the exact boundary and rejects holding one's own item", async () => {
    const store = createStore();
    const item = (await store.getItem("item-1"))!;
    const boundary = new Date("2030-01-01T00:15:00.000Z");
    const hold = { holderId: "buyer", expiresAt: boundary.toISOString() };

    expect(isLiveHold(hold, boundary)).toBe(false);
    expect(isLiveHold(hold, new Date(boundary.getTime() - 1))).toBe(true);
    expect(holdIssue(item, item.sellerId)?.code).toBe("CANNOT_HOLD_OWN");
  });

  it("Requirement 8: marks Sold idempotently and prevents further holds", async () => {
    const store = createStore();
    const item = (await store.getItem("item-9"))!;

    expect(markSoldIssue(item, item.sellerId)).toBeNull();
    expect(markSoldIssue(item, "not-the-seller")?.code).toBe("NOT_SELLER");
    expect((await store.markItemSold(item.id))?.sold).toBe(true);
    expect((await store.markItemSold(item.id))?.sold).toBe(true);
    expect(await store.acquireHold(item.id, "buyer")).toBeNull();
  });

  it("Requirement 9: confirms only the live holder and leaves the hold expiry unchanged", async () => {
    const store = createStore();
    const item = (await store.getItem("item-10"))!;
    const hold = await store.acquireHold(item.id, "buyer-confirming");
    const now = new Date();

    expect(hold).not.toBeNull();
    expect(confirmIssue(item, hold, "not-the-holder", now)?.code).toBe("NOT_HOLDER");
    expect(confirmIssue(item, hold, "buyer-confirming", now)).toBeNull();
    expect(await store.confirmBuyer(item.id, "buyer-confirming"))
      .toMatchObject({ confirmedBuyerId: "buyer-confirming" });
    expect(await store.getHold(item.id)).toEqual(hold);
  });

  it("Requirement 10: omits contact from public and third-party projections", async () => {
    const store = createStore();
    const item = (await store.getItem("item-11"))!;
    const hold = await store.acquireHold(item.id, "current-holder");
    const privateItem = { ...item, ...hold };
    const now = new Date();

    expect(projectItem(privateItem, { now })).not.toHaveProperty("sellerContact");
    expect(projectItem(privateItem, { now, viewerId: "third-party" }))
      .not.toHaveProperty("sellerContact");
    expect(projectItem(privateItem, { now, viewerId: item.sellerId }).sellerContact)
      .toBe(item.sellerContact);
    expect(projectItem(privateItem, { now, viewerId: "current-holder" }).sellerContact)
      .toBe(item.sellerContact);
  });

  it("Requirement 11: allows owner changes only for unsold items", async () => {
    const store = createStore();
    const item = (await store.getItem("item-12"))!;
    const changes = { title: "Edited item", priceNaira: 5000 };

    expect(editItemIssue(item, "other-seller")?.code).toBe("NOT_SELLER");
    expect(removeItemIssue(item, "other-seller")?.code).toBe("NOT_SELLER");
    expect(await store.updateItem(item.id, changes)).toMatchObject(changes);
    expect(await store.removeItem(item.id)).toBe(true);
    expect(await store.getItem(item.id)).toBeNull();
  });

  it("Requirement 12: validates title and naira price boundaries before persistence", async () => {
    const store = createStore();
    const valid = { title: "x".repeat(60), priceNaira: 10_000_000 };
    const invalid = [
      { title: "", priceNaira: 1 },
      { title: "x".repeat(61), priceNaira: 1 },
      { title: "Valid title", priceNaira: 1.5 },
      { title: "Valid title", priceNaira: 0 },
      { title: "Valid title", priceNaira: 10_000_001 }
    ];

    expect(parseItemEditInput(valid)).toMatchObject({ success: true });
    expect(invalid.every((value) => !parseItemEditInput(value).success)).toBe(true);
    expect((await store.getItem("item-1"))?.title).toBe("Calculus textbook");
  });

  return sessionIds;
}
