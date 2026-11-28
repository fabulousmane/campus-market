import { createElement } from "react";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import MarketplaceHeader from "../../app/marketplace-header";

describe("marketplace refresh", () => {
  it("renders status filters, active hold count, and signed-in account in the nav", () => {
    const markup = renderToStaticMarkup(createElement(MarketplaceHeader, {
      activeHoldCount: 2,
      selectedStatus: "Listed",
      viewerName: "Ada Okafor"
    }));

    expect(markup).toContain("Campus");
    expect(markup).toContain("Market");
    expect(markup).toContain("Available");
    expect(markup).toContain("On hold");
    expect(markup).toContain("Holds");
    expect(markup).toContain(">2</strong>");
    expect(markup).toContain("Signed in: Ada Okafor");
  });

  it("defines the marketplace palette, accessible focus outline, and narrow-screen layout", () => {
    const css = readFileSync("app/globals.css", "utf8");

    expect(css).toContain("#131921");
    expect(css).toContain("#232f3e");
    expect(css).toContain("#eaeded");
    expect(css).toContain("#ffd814");
    expect(css).toContain("#f7ca00");
    expect(css).toContain(":focus-visible");
    expect(css).toContain("@media (max-width: 340px)");
    expect(css).toContain(".item-detail-layout");
  });
});
