import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Page from "../app/page";

describe("home page", () => {
  it("renders the Campus Market landing page", () => {
    const html = renderToStaticMarkup(createElement(Page));

    expect(html).toContain("Campus Market");
  });
});
