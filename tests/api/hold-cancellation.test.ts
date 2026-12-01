import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as login } from "../../app/api/auth/login/route";
import { GET as getItem } from "../../app/api/items/[id]/route";
import { DELETE as releaseHold } from "../../app/api/items/hold/route";
import { POST as holdItem } from "../../app/api/items/hold/route";
import { DEMO_PASSWORD } from "../../lib/rules/auth";
import { seedUsers } from "../../lib/store/seed";

function requestWithCookie(url: string, method: string, body: unknown, cookie?: string): Request {
  return new Request(url, {
    method,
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
    "POST",
    { phone, password: DEMO_PASSWORD }
  ));

  expect(response.status).toBe(200);
  return response.headers.get("set-cookie")!.split(";")[0];
}

describe("DELETE /api/items/hold", () => {
  it("allows only the active buyer to release and immediately returns the item to Listed", async () => {
    const holderCookie = await loginAs(seedUsers[0].phone);
    const competitorCookie = await loginAs(seedUsers[2].phone);
    const itemId = "item-12";
    const held = await holdItem(requestWithCookie(
      "http://localhost/api/items/hold",
      "POST",
      { itemId },
      holderCookie
    ));

    expect(held.status).toBe(200);

    const denied = await releaseHold(requestWithCookie(
      "http://localhost/api/items/hold",
      "DELETE",
      { itemId },
      competitorCookie
    ));

    expect(denied.status).toBe(403);
    await expect(denied.json()).resolves.toMatchObject({
      error: { code: "NOT_HOLDER", message: expect.any(String) }
    });

    const released = await releaseHold(requestWithCookie(
      "http://localhost/api/items/hold",
      "DELETE",
      { itemId },
      holderCookie
    ));

    expect(released.status).toBe(200);
    await expect(released.json()).resolves.toEqual({ released: true });

    const itemResponse = await getItem(
      new Request(`http://localhost/api/items/${itemId}`),
      { params: Promise.resolve({ id: itemId }) }
    );
    await expect(itemResponse.json()).resolves.toMatchObject({
      item: { status: "Listed" }
    });
  });

  it("returns an error envelope when there is no active hold", async () => {
    const buyerCookie = await loginAs(seedUsers[3].phone);
    const response = await releaseHold(requestWithCookie(
      "http://localhost/api/items/hold",
      "DELETE",
      { itemId: "item-11" },
      buyerCookie
    ));

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "HOLD_EXPIRED", message: expect.any(String) }
    });
  });

  it("rejects unauthenticated and malformed release requests", async () => {
    const unauthenticated = await releaseHold(requestWithCookie(
      "http://localhost/api/items/hold",
      "DELETE",
      { itemId: "item-10" }
    ));
    const malformed = await releaseHold(requestWithCookie(
      "http://localhost/api/items/hold",
      "DELETE",
      { itemId: 10 },
      await loginAs(seedUsers[4].phone)
    ));

    expect(unauthenticated.status).toBe(401);
    await expect(unauthenticated.json()).resolves.toMatchObject({
      error: { code: "INVALID_LOGIN", message: expect.any(String) }
    });
    expect(malformed.status).toBe(400);
    await expect(malformed.json()).resolves.toMatchObject({
      error: { code: "INVALID_INPUT", message: expect.any(String) }
    });
  });
});

afterEach(() => {
  vi.useRealTimers();
});
