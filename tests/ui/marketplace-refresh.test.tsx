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
    expect(markup).toContain("signed-in-pill");
  });

  it("defines the marketplace palette, accessible focus outline, and narrow-screen layout", () => {
    const css = readFileSync("app/globals.css", "utf8");

    expect(css).toContain("#f8fafc");
    expect(css).toContain("#0b1120");
    expect(css).toContain("#f59e0b");
    expect(css).toContain("#fbbf24");
    expect(css).toContain("#10b981");
    expect(css).toContain("#d97706");
    expect(css).toContain("backdrop-filter: blur(12px)");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain("box-shadow");
    expect(css).toContain("status-listed::before");
    expect(css).toContain(":focus-visible");
    expect(css).toContain("translateY(-2px)");
    expect(css).toContain("@keyframes available-pulse");
    expect(css).toContain("prefers-reduced-motion: reduce");
    expect(css).toContain("@media (max-width: 340px)");
    expect(css).toContain(".buy-box");
    expect(css).toContain("position: sticky");
  });

  it("loads the requested UI and monospaced fonts through next/font", () => {
    const layout = readFileSync("app/layout.tsx", "utf8");

    expect(layout).toContain("Plus_Jakarta_Sans");
    expect(layout).toContain("JetBrains_Mono");
    expect(layout).toContain("500");
    expect(layout).toContain("600");
    expect(layout).toContain("700");
    expect(layout).toContain("800");
    expect(layout).toContain("variable:");
    expect(layout).toContain("font-plus-jakarta");
    expect(layout).toContain("font-jetbrains-mono");
  });

  it("renders a branded header and a monospace campus item identifier", () => {
    const header = readFileSync("app/marketplace-header.tsx", "utf8");
    const detail = readFileSync("app/items/[id]/page.tsx", "utf8");

    expect(header).toContain("brand-mark");
    expect(header).toContain("Campus Market");
    expect(detail).toContain("item-id");
    expect(detail).toContain("Campus item");
  });

  it("retains the marketplace focus, skip link, and safe React text rendering", () => {
    const css = readFileSync("app/globals.css", "utf8");
    const page = readFileSync("app/page.tsx", "utf8");

    expect(css).toContain(":focus-visible");
    expect(page).toContain("Skip to main content");
    expect(page).toContain("{item.title}");
    expect(page).not.toContain("dangerouslySetInnerHTML");
  });

  it("preserves accessibility and responsive layout", () => {
    const css = readFileSync("app/globals.css", "utf8");

    expect(css).toContain(":focus-visible");
    expect(css).toContain("@media (max-width: 340px)");
    expect(css).toContain(".item-detail-layout");
  });
});
