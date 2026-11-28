import { describe, expect, it } from "vitest";
import { POST as login } from "../../app/api/auth/login/route";
import { GET as session } from "../../app/api/auth/session/route";
import { DEMO_PASSWORD } from "../../lib/rules/auth";
import { ERROR_CODES } from "../../lib/rules/errors";
import { seedUsers } from "../../lib/store/seed";

function loginRequest(body: unknown): Request {
  return new Request("http://localhost/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
}

describe("POST /api/auth/login", () => {
  it("supports a native form submission and redirects after setting the session cookie", async () => {
    const user = seedUsers[0];
    const response = await login(new Request("http://localhost/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ phone: user.phone, password: DEMO_PASSWORD })
    }));

    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("http://localhost/");
    expect(response.headers.get("set-cookie")).toMatch(/campus-market-session=[^;]+/);
  });

  it("redirects invalid native form submissions without exposing credentials or creating a session", async () => {
    const response = await login(new Request("http://localhost/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ phone: seedUsers[0].phone, password: "wrong" })
    }));

    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("http://localhost/sign-in?error=INVALID_LOGIN");
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("creates a server-checked session for a seeded demo user", async () => {
    const user = seedUsers[0];
    const response = await login(loginRequest({ phone: user.phone, password: DEMO_PASSWORD }));
    const body = await response.json();
    const cookie = response.headers.get("set-cookie");

    expect(response.status).toBe(200);
    expect(body.user).toEqual({ id: user.id, name: user.name });
    expect(cookie).toMatch(/campus-market-session=[^;]+/);
    expect(cookie).toContain("HttpOnly");
    expect(body).not.toHaveProperty("password");

    const sessionResponse = await session(new Request("http://localhost/api/auth/session", {
      headers: { Cookie: cookie!.split(";")[0] }
    }));

    expect(sessionResponse.status).toBe(200);
    await expect(sessionResponse.json()).resolves.toEqual({ user: { id: user.id, name: user.name } });
  });

  it.each([
    ["empty credentials", { phone: "", password: "" }],
    ["unknown phone", { phone: "000-000-0099", password: DEMO_PASSWORD }],
    ["wrong password", { phone: seedUsers[0].phone, password: "not-the-demo-password" }]
  ])("returns an INVALID_LOGIN envelope and no session for %s", async (_label, payload) => {
    const response = await login(loginRequest(payload));
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(Object.keys(body)).toEqual(["error"]);
    expect(Object.keys(body.error).sort()).toEqual(["code", "message"]);
    expect(body.error.code).toBe("INVALID_LOGIN");
    expect(ERROR_CODES).toEqual([
      "INVALID_LOGIN",
      "ALREADY_HELD",
      "CANNOT_HOLD_OWN",
      "ITEM_SOLD",
      "NOT_SELLER",
      "NOT_HOLDER",
      "HOLD_EXPIRED",
      "INVALID_INPUT"
    ]);
    expect(ERROR_CODES).toContain(body.error.code);
    expect(body.error.message).toEqual(expect.any(String));
    expect(JSON.stringify(body)).not.toMatch(/stack| at \w|Error:/i);
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("rejects a malformed JSON body without returning a stack trace or session", async () => {
    const response = await login(new Request("http://localhost/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{"
    }));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe("INVALID_INPUT");
    expect(Object.keys(body)).toEqual(["error"]);
    expect(Object.keys(body.error).sort()).toEqual(["code", "message"]);
    expect(JSON.stringify(body)).not.toMatch(/stack| at \w|Error:/i);
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("rejects values that do not match the login schema as INVALID_INPUT", async () => {
    const response = await login(loginRequest({ phone: 17, password: null }));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe("INVALID_INPUT");
    expect(Object.keys(body)).toEqual(["error"]);
    expect(Object.keys(body.error).sort()).toEqual(["code", "message"]);
    expect(response.headers.get("set-cookie")).toBeNull();
  });
});

describe("GET /api/auth/session", () => {
  it("returns a standard login error when no valid session is present", async () => {
    const response = await session(new Request("http://localhost/api/auth/session"));
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body).toEqual({
      error: {
        code: "INVALID_LOGIN",
        message: expect.any(String)
      }
    });
    expect(Object.keys(body)).toEqual(["error"]);
    expect(Object.keys(body.error).sort()).toEqual(["code", "message"]);
  });
});
