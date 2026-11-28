import { describe, expect, it, vi } from "vitest";
import nextConfig from "../next.config.mjs";

describe("security headers", () => {
  it("sets a production CSP without unsafe-eval and baseline browser security headers", async () => {
    vi.stubEnv("NODE_ENV", "production");

    try {
      const routes = await nextConfig.headers?.();
      const headers = routes?.flatMap((route) => route.headers);
      const values = new Map(headers?.map(({ key, value }) => [key.toLowerCase(), value]));

      expect(values.get("content-security-policy")).toBeTruthy();
      expect(values.get("content-security-policy")).not.toContain("unsafe-eval");
      expect(values.get("x-content-type-options")).toBe("nosniff");
      expect(values.get("x-frame-options")).toBe("DENY");
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
