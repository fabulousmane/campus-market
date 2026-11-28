import { describe, expect, it } from "vitest";
import nextConfig from "../next.config.mjs";

describe("security headers", () => {
  it("sets a CSP and baseline browser security headers", async () => {
    const routes = await nextConfig.headers?.();
    const headers = routes?.flatMap((route) => route.headers);
    const values = new Map(headers?.map(({ key, value }) => [key.toLowerCase(), value]));

    expect(values.get("content-security-policy")).toBeTruthy();
    expect(values.get("x-content-type-options")).toBe("nosniff");
    expect(values.get("x-frame-options")).toBe("DENY");
  });
});
