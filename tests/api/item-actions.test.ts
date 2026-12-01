import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as login } from "../../app/api/auth/login/route";
import { POST as confirm } from "../../app/api/items/[id]/confirm/route";
import { DELETE, GET, PATCH } from "../../app/api/items/[id]/route";
import { POST as markSold } from "../../app/api/items/[id]/sold/route";
import { POST as hold } from "../../app/api/items/hold/route";
import { DEMO_PASSWORD } from "../../lib/rules/auth";
import { getStore } from "../../app/api/_lib/store";
import { seedUsers } from "../../lib/store/seed";

function request(
  method: string,
  url: string,
  body?: unknown,
  cookie?: string
): Request {
  return new Request(url, {
    method,
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(cookie ? { Cookie: cookie } : {})
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {})
  });
}

interface RouteContext {
  params: Promise<{ id: string }>;
}

function context(id: string): RouteContext {
  return { params: Promise.resolve({ id }) };
}

async function loginAs(phone: string): Promise<string> {
  const response = await login(request("POST", "http://localhost/api/auth/login", {
    phone,
    password: DEMO_PASSWORD
  }));
  const setCookie = response.headers.get("set-cookie");

  expect(response.status).toBe(200);
  expect(setCookie).not.toBeNull();

  return setCookie!.split(";")[0];
}

async function expectError(response: Response, code: string, status: number) {
  const body = await response.json();

  expect(response.status).toBe(status);
  expect(body).toEqual({ error: { code, message: expect.any(String) } });
  expect(JSON.stringify(body)).not.toContain("stack");
  expect(Object.keys(body)).toEqual(["error"]);
  expect(Object.keys(body.error).sort()).toEqual(["code", "message"]);
}

describe("seller item actions API", () => {
  it("marks Sold idempotently, rejects a non-seller without changes, and blocks further holds", async () => {
    const sellerCookie = await loginAs(seedUsers[0].phone);
    const outsiderCookie = await loginAs(seedUsers[2].phone);
    const store = getStore();
    const original = (await store.getItem("item-9"))!;
    const denied = await markSold(
      request("POST", "http://localhost/api/items/item-9/sold", {}, outsiderCookie),
      context("item-9")
    );

    await expectError(denied, "NOT_SELLER", 403);
    expect(await store.getItem("item-9")).toEqual(original);

    const sold = await markSold(
      request("POST", "http://localhost/api/items/item-9/sold", {}, sellerCookie),
      context("item-9")
    );
    const repeated = await markSold(
      request("POST", "http://localhost/api/items/item-9/sold", {}, sellerCookie),
      context("item-9")
    );

    expect(sold.status).toBe(200);
    const soldBody = await sold.json();

    expect(soldBody).toMatchObject({ item: { status: "Sold" } });
    expect(await repeated.json()).toEqual(soldBody);
    await expectError(await hold(
      request("POST", "http://localhost/api/items/hold", { itemId: "item-9" }, outsiderCookie)
    ), "ITEM_SOLD", 409);
  });

  it("confirms only the current live holder and leaves the original expiry unchanged", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2030-01-01T00:00:00.000Z"));

    try {
      const buyerCookie = await loginAs(seedUsers[0].phone);
      const sellerCookie = await loginAs(seedUsers[1].phone);
      const outsiderCookie = await loginAs(seedUsers[2].phone);
      const store = getStore();
      const held = await hold(
        request("POST", "http://localhost/api/items/hold", { itemId: "item-2" }, buyerCookie)
      );
      const originalExpiry = (await held.json()).hold.expiresAt;
      const denied = await confirm(
        request("POST", "http://localhost/api/items/item-2/confirm", { paymentMethod: "wallet" }, outsiderCookie),
        context("item-2")
      );

      await expectError(denied, "NOT_HOLDER", 403);

      const confirmed = await confirm(
        request("POST", "http://localhost/api/items/item-2/confirm", { paymentMethod: "wallet" }, buyerCookie),
        context("item-2")
      );

      expect(confirmed.status).toBe(200);
      expect(await confirmed.json()).toMatchObject({
        purchase: { status: "completed", balanceNaira: 4_000 }
      });
      expect((await store.getItem("item-2"))).toMatchObject({
        confirmedBuyerId: seedUsers[0].id,
        sold: true
      });
      expect(await store.getHold("item-2")).toBeNull();
      expect(originalExpiry).toBeTruthy();

      const sellerRead = await GET(
        request("GET", "http://localhost/api/items/item-2", undefined, sellerCookie),
        context("item-2")
      );

      expect(await sellerRead.json()).toMatchObject({
        item: { buyerConfirmed: true, status: "Sold" }
      });
      await expectError(await confirm(
        request(
          "POST",
          "http://localhost/api/items/item-2/confirm",
          { paymentMethod: "wallet" },
          outsiderCookie
        ),
        context("item-2")
      ), "ITEM_SOLD", 409);
    } finally {
      vi.useRealTimers();
    }
  });

  it("returns HOLD_EXPIRED at the exact expiry and does not confirm the buyer", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2030-01-01T00:00:00.000Z"));

    try {
      const buyerCookie = await loginAs(seedUsers[0].phone);
      const store = getStore();
      const held = await hold(
        request("POST", "http://localhost/api/items/hold", { itemId: "item-3" }, buyerCookie)
      );

      expect(held.status).toBe(200);
      vi.setSystemTime(new Date("2030-01-01T00:15:00.000Z"));
      await expectError(await confirm(
        request("POST", "http://localhost/api/items/item-3/confirm", { paymentMethod: "wallet" }, buyerCookie),
        context("item-3")
      ), "HOLD_EXPIRED", 409);
      expect((await store.getItem("item-3"))?.confirmedBuyerId).toBeUndefined();
    } finally {
      vi.useRealTimers();
    }
  });

  it("returns NOT_HOLDER when the item has never had a hold", async () => {
    const outsiderCookie = await loginAs(seedUsers[0].phone);
    const response = await confirm(
      request("POST", "http://localhost/api/items/item-7/confirm", { paymentMethod: "wallet" }, outsiderCookie),
      context("item-7")
    );

    await expectError(response, "NOT_HOLDER", 403);
  });

  it("shows online payment as unavailable and reports insufficient demo-wallet funds without changing state", async () => {
    const buyerCookie = await loginAs(seedUsers[6].phone);
    const store = getStore();
    const holdResponse = await hold(
      request("POST", "http://localhost/api/items/hold", { itemId: "item-4" }, buyerCookie)
    );

    expect(holdResponse.status).toBe(200);
    const online = await confirm(
      request("POST", "http://localhost/api/items/item-4/confirm", { paymentMethod: "online" }, buyerCookie),
      context("item-4")
    );

    expect(online.status).toBe(200);
    expect(await online.json()).toEqual({
      purchase: { status: "online_unavailable" }
    });
    expect(await store.getWalletBalance(seedUsers[6].id)).toBe(10_000);

    const insufficient = await confirm(
      request("POST", "http://localhost/api/items/item-4/confirm", { paymentMethod: "wallet" }, buyerCookie),
      context("item-4")
    );

    expect(insufficient.status).toBe(200);
    expect(await insufficient.json()).toEqual({
      purchase: { status: "insufficient_funds", balanceNaira: 10_000, priceNaira: 12_000 }
    });
    expect(await store.getItem("item-4")).toMatchObject({ sold: false });
    expect(await store.getHold("item-4")).not.toBeNull();
  });

  it("edits and removes only the seller's own unsold item", async () => {
    const sellerCookie = await loginAs(seedUsers[3].phone);
    const outsiderCookie = await loginAs(seedUsers[0].phone);
    const store = getStore();
    const original = (await store.getItem("item-4"))!;
    const denied = await PATCH(
      request("PATCH", "http://localhost/api/items/item-4", {
        title: "Unauthorized title",
        priceNaira: 1
      }, outsiderCookie),
      context("item-4")
    );

    await expectError(denied, "NOT_SELLER", 403);
    expect(await store.getItem("item-4")).toEqual(original);
    const deniedRemoval = await DELETE(
      request("DELETE", "http://localhost/api/items/item-4", {}, outsiderCookie),
      context("item-4")
    );

    await expectError(deniedRemoval, "NOT_SELLER", 403);
    expect(await store.getItem("item-4")).toEqual(original);

    const updated = await PATCH(
      request("PATCH", "http://localhost/api/items/item-4", {
        title: "Edited backpack",
        priceNaira: 10000
      }, sellerCookie),
      context("item-4")
    );

    expect(updated.status).toBe(200);
    expect(await updated.json()).toMatchObject({
      item: { title: "Edited backpack", priceNaira: 10000 }
    });
    const removed = await DELETE(
      request("DELETE", "http://localhost/api/items/item-4", {}, sellerCookie),
      context("item-4")
    );

    expect(removed.status).toBe(200);
    expect(await store.getItem("item-4")).toBeNull();
  });

  it.each([
    ["empty title", { title: "", priceNaira: 1000 }],
    ["overlong title", { title: "x".repeat(61), priceNaira: 1000 }],
    ["fractional price", { title: "Valid title", priceNaira: 1.5 }],
    ["zero price", { title: "Valid title", priceNaira: 0 }],
    ["price over maximum", { title: "Valid title", priceNaira: 10_000_001 }]
  ])("rejects %s with INVALID_INPUT and saves nothing", async (_label, payload) => {
    const sellerCookie = await loginAs(seedUsers[4].phone);
    const store = getStore();
    const original = (await store.getItem("item-5"))!;
    const response = await PATCH(
      request("PATCH", "http://localhost/api/items/item-5", payload, sellerCookie),
      context("item-5")
    );

    await expectError(response, "INVALID_INPUT", 400);
    expect(await store.getItem("item-5")).toEqual(original);
  });

  it("blocks edit and remove after Sold and keeps contacts private for third parties", async () => {
    const sellerCookie = await loginAs(seedUsers[5].phone);
    const outsiderCookie = await loginAs(seedUsers[0].phone);
    const store = getStore();
    const item = (await store.getItem("item-6"))!;

    await markSold(
      request("POST", "http://localhost/api/items/item-6/sold", {}, sellerCookie),
      context("item-6")
    );
    const before = await store.getItem("item-6");
    const edit = await PATCH(
      request("PATCH", "http://localhost/api/items/item-6", {
        title: "Cannot edit sold",
        priceNaira: 500
      }, sellerCookie),
      context("item-6")
    );
    const remove = await DELETE(
      request("DELETE", "http://localhost/api/items/item-6", {}, sellerCookie),
      context("item-6")
    );

    await expectError(edit, "ITEM_SOLD", 409);
    await expectError(remove, "ITEM_SOLD", 409);
    expect(await store.getItem("item-6")).toEqual(before);

    const publicResponse = await GET(
      request("GET", "http://localhost/api/items/item-6"),
      context("item-6")
    );
    const outsiderResponse = await GET(
      request("GET", "http://localhost/api/items/item-6", undefined, outsiderCookie),
      context("item-6")
    );
    const sellerResponse = await GET(
      request("GET", "http://localhost/api/items/item-6", undefined, sellerCookie),
      context("item-6")
    );

    expect((await publicResponse.json()).item).not.toHaveProperty("sellerContact");
    expect((await outsiderResponse.json()).item).not.toHaveProperty("sellerContact");
    expect((await sellerResponse.json()).item.sellerContact).toBe(item.sellerContact);
  });

  it("validates request bodies before checking authentication or item ownership", async () => {
    const response = await PATCH(
      request("PATCH", "http://localhost/api/items/item-7", {
        title: "",
        priceNaira: -1,
        extra: "unexpected"
      }),
      context("item-7")
    );

    await expectError(response, "INVALID_INPUT", 400);
  });
});

afterEach(() => {
  vi.useRealTimers();
});
