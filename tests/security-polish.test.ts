import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import config from "../next.config.mjs";
import { parseItemEditInput } from "../lib/api/schemas";
import { ERROR_CODES, appError } from "../lib/rules/errors";
import { errorResponse } from "../app/api/_lib/responses";

describe("security and accessibility polish", () => {
  it("sets the required security headers on every route", async () => {
    if (!config.headers) {
      throw new Error("Next.js response headers must be configured.");
    }

    const configuredHeaders = await config.headers();
    const headers = configuredHeaders[0].headers;
    const csp = headers.find((header) => header.key === "Content-Security-Policy")?.value ?? "";

    expect(headers).toEqual(expect.arrayContaining([
      { key: "Content-Security-Policy", value: expect.stringContaining("frame-ancestors 'none'") },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" }
    ]));
    expect(csp).toContain("default-src 'self'");

    if (process.env.NODE_ENV !== "development") {
      expect(csp).not.toContain("'unsafe-eval'");
    }
  });

  it("allows the temporary preview tunnel to load development assets", () => {
    expect(config.allowedDevOrigins).toContain("*.trycloudflare.com");
  });

  it("uses only the eight allowed codes and preserves the exact error envelope", async () => {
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

    for (const code of ERROR_CODES) {
      const response = errorResponse(appError(code, `Plain message for ${code}`), 400);
      const body = await response.json();

      expect(body).toEqual({
        error: { code, message: `Plain message for ${code}` }
      });
      expect(Object.keys(body)).toEqual(["error"]);
      expect(JSON.stringify(body)).not.toContain("stack");
    }
  });

  it("rejects unsafe title lengths and accepts exact valid boundaries", () => {
    expect(parseItemEditInput({ title: "  ", priceNaira: 1 }).success).toBe(false);
    expect(parseItemEditInput({ title: "x".repeat(61), priceNaira: 1 }).success).toBe(false);
    expect(parseItemEditInput({ title: "x".repeat(60), priceNaira: 1 }).success).toBe(true);
    expect(parseItemEditInput({ title: `${"x".repeat(60)} `, priceNaira: 1 }).success).toBe(false);
    expect(parseItemEditInput({ title: "x", priceNaira: 1 }).success).toBe(true);
    expect(parseItemEditInput({ title: "x", priceNaira: 10_000_000 }).success).toBe(true);
  });

  it("escapes user-provided text in rendered HTML", () => {
    const payload = `<img src=x onerror="alert(1)">`;
    const markup = renderToStaticMarkup(createElement("p", null, payload));

    expect(markup).toContain("&lt;img");
    expect(markup).not.toContain("<img");
  });

  it("provides an obvious keyboard focus indicator", () => {
    const css = readFileSync("app/globals.css", "utf8");

    expect(css).toMatch(/:focus-visible/);
    expect(css).toMatch(/outline/);
  });

  it("provides skip links to the main content on all primary screens", () => {
    const screens = [
      "app/page.tsx",
      "app/sign-in/page.tsx",
      "app/items/[id]/page.tsx"
    ];

    for (const screen of screens) {
      const source = readFileSync(screen, "utf8");

      expect(source).toContain('href="#main-content"');
      expect(source).toContain('id="main-content"');
    }
  });

  it("keeps Redis secrets out of client components and public environment variables", () => {
    const clientFiles = [
      "app/items/hold-panel.tsx",
      "app/items/item-actions.tsx",
      "app/sign-in-form.tsx"
    ];

    for (const file of clientFiles) {
      const source = readFileSync(file, "utf8");

      expect(source).not.toMatch(/REDIS_REST_(URL|TOKEN)|NEXT_PUBLIC_/);
    }
  });
});
