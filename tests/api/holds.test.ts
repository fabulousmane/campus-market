import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as login } from "../../app/api/auth/login/route";
import { GET as getItem } from "../../app/api/items/[id]/route";
import { POST as hold } from "../../app/api/items/hold/route";
import { DEMO_PASSWORD } from "../../lib/rules/auth";
import { seedUsers } from "../../lib/store/seed";
import { getStore } from "../../app/api/_lib/store";

function requestWithCookie(url: string, body: unknown, cookie?: string): Request {
  return new Request(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(cookie ? { Cookie: cookie } : {})
    },
    body: JSON.stringify(body)
  });
}

async function loginAs(phone: string): Promise<string> {
  const response = await login(requestWithCookie(
    "http://localhost/api/auth/login",
    { phone, password: DEMO_PASSWORD }
  ));
  const setCookie = response.headers.get("set-cookie");

  expect(response.status).toBe(200);
  expect(setCookie).not.toBeNull();

  return setCookie!.split(";")[0];
}

describe("POST /api/items/hold", () => {
  it("requires a signed-in buyer and validates the body before business rules", async () => {
    const unauthenticated = await hold(requestWithCookie(
      "http://localhost/api/items/hold",
      { itemId: "item-2" }
    ));
    const badInput = await hold(requestWithCookie(
      "http://localhost/api/items/hold",
      { itemId: 7 },
      await loginAs(seedUsers[0].phone)
    ));

    expect(unauthenticated.status).toBe(401);
    await expect(unauthenticated.json()).resolves.toEqual({
      error: { code: "INVALID_LOGIN", message: expect.any(String) }
    });
    expect(badInput.status).toBe(400);
    await expect(badInput.json()).resolves.toEqual({
      error: { code: "INVALID_INPUT", message: expect.any(String) }
    });
  });

  it("returns the server-generated 15-minute expiry and the same hold on a duplicate request", async () => {
    const cookie = await loginAs(seedUsers[0].phone);
    const before = Date.now();
    const response = await hold(requestWithCookie(
      "http://localhost/api/items/hold",
      { itemId: "item-2" },
      cookie
    ));
    const body = await response.json();
    const after = Date.now();
    const retry = await hold(requestWithCookie(
      "http://localhost/api/items/hold",
      { itemId: "item-2" },
      cookie
    ));

    expect(response.status).toBe(200);
    expect(body.hold.holderId).toBe(seedUsers[0].id);
    expect(Date.parse(body.hold.expiresAt)).toBeGreaterThanOrEqual(before + 899_000);
    expect(Date.parse(body.hold.expiresAt)).toBeLessThanOrEqual(after + 900_000);
    await expect(retry.json()).resolves.toEqual(body);
  });

  it("rejects own-item holds with the exact error envelope", async () => {
    const sellerCookie = await loginAs(seedUsers[1].phone);
    const response = await hold(requestWithCookie(
      "http://localhost/api/items/hold",
      { itemId: "item-2" },
      sellerCookie
    ));

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toEqual({
      error: {
        code: "CANNOT_HOLD_OWN",
        message: expect.any(String)
      }
    });
  });

  it("returns ALREADY_HELD for a competing buyer and preserves the exact error shape", async () => {
    const competitorCookie = await loginAs(seedUsers[2].phone);
    const response = await hold(requestWithCookie(
      "http://localhost/api/items/hold",
      { itemId: "item-2" },
      competitorCookie
    ));
    const body = await response.json();

    expect(response.status).toBe(409);
    expect(body).toEqual({
      error: {
        code: "ALREADY_HELD",
        message: expect.any(String)
      }
    });
    expect(Object.keys(body)).toEqual(["error"]);
    expect(Object.keys(body.error).sort()).toEqual(["code", "message"]);
  });
});

describe("item read and contact privacy", () => {
  it("omits contacts for the public and includes them for the seller and live holder only", async () => {
    const sellerCookie = await loginAs(seedUsers[1].phone);
    const holderCookie = await loginAs(seedUsers[0].phone);
    const store = getStore();
    const outsiderSession = "00000000-0000-4000-8000-000000000003";
    await store.createSession(outsiderSession, seedUsers[2].id, 60);
    const sellerRequest = new Request("http://localhost/api/items/item-2", {
      headers: { Cookie: sellerCookie }
    });
    const holderRequest = new Request("http://localhost/api/items/item-2", {
      headers: { Cookie: holderCookie }
    });
    const outsiderRequest = new Request("http://localhost/api/items/item-2", {
      headers: { Cookie: `campus-market-session=${outsiderSession}` }
    });
    const publicResponse = await getItem(
      new Request("http://localhost/api/items/item-2"),
      { params: Promise.resolve({ id: "item-2" }) }
    );
    const outsiderResponse = await getItem(outsiderRequest, {
      params: Promise.resolve({ id: "item-2" })
    });
    const sellerResponse = await getItem(sellerRequest, {
      params: Promise.resolve({ id: "item-2" })
    });
    const holderResponse = await getItem(holderRequest, {
      params: Promise.resolve({ id: "item-2" })
    });
    const publicBody = await publicResponse.json();
    const outsiderBody = await outsiderResponse.json();
    const sellerBody = await sellerResponse.json();
    const holderBody = await holderResponse.json();

    expect(publicBody.item.status).toBe("Held");
    expect(publicBody.item).not.toHaveProperty("sellerContact");
    expect(publicBody.item).not.toHaveProperty("phone");
    expect(outsiderBody.item).not.toHaveProperty("sellerContact");
    expect(outsiderBody.item).not.toHaveProperty("phone");
    expect(sellerBody.item.sellerContact).toBe(seedUsers[1].phone);
    expect(holderBody.item.sellerContact).toBe(seedUsers[1].phone);
  });

  it("shows Listed after server expiry and lets the next buyer hold the item", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2030-01-01T00:00:00.000Z"));

    try {
      const firstBuyerCookie = await loginAs(seedUsers[0].phone);
      const initialHold = await hold(requestWithCookie(
        "http://localhost/api/items/hold",
        { itemId: "item-3" },
        firstBuyerCookie
      ));

      expect(initialHold.status).toBe(200);
      vi.setSystemTime(new Date("2030-01-01T00:15:00.000Z"));
      const itemResponse = await getItem(
        new Request("http://localhost/api/items/item-3"),
        { params: Promise.resolve({ id: "item-3" }) }
      );
      const itemBody = await itemResponse.json();

      expect(itemBody.item.status).toBe("Listed");
      expect(itemBody.item).not.toHaveProperty("sellerContact");

      const nextBuyerCookie = await loginAs(seedUsers[3].phone);
      const nextHold = await hold(requestWithCookie(
        "http://localhost/api/items/hold",
        { itemId: "item-3" },
        nextBuyerCookie
      ));

      expect(nextHold.status).toBe(200);
      await expect(nextHold.json()).resolves.toMatchObject({
        hold: { holderId: seedUsers[3].id }
      });
    } finally {
      vi.useRealTimers();
    }
  });
});

afterEach(() => {
  vi.useRealTimers();
});
