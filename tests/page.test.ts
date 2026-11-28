import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Page from "../app/page";

vi.mock("next/headers", () => ({
  cookies: async () => ({ getAll: () => [] })
}));

describe("home page", () => {
  it("renders the Campus Market browse page with seeded listings", async () => {
    const html = renderToStaticMarkup(await Page());

    expect(html).toContain("Campus Market");
    expect(html).toContain("Calculus textbook");
    expect(html).toContain("In Stock · Available");
    expect(html).toContain("All items");
    expect(html).toContain("₦");
    expect(html).not.toContain("sellerContact");
    expect(html).not.toContain("000-000-0001");
  });
});
