import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DEMO_PASSWORD } from "../../lib/rules/auth";
import { seedUsers } from "../../lib/store/seed";
import SignInForm from "../../app/sign-in-form";
import SignInPage from "../../app/sign-in/page";

describe("sign-in screen", () => {
  it("shows a fake demo phone number and the shared demo password", () => {
    const html = renderToStaticMarkup(createElement(SignInForm, {
      demoPhone: seedUsers[0].phone,
      demoPassword: DEMO_PASSWORD
    }));

    expect(html).toContain(seedUsers[0].phone);
    expect(html).toContain(DEMO_PASSWORD);
    expect(html).toContain("Demo credentials");
  });

  it("renders the sign-in screen with the visible demo credentials", async () => {
    const html = renderToStaticMarkup(await SignInPage());

    expect(html).toContain(seedUsers[0].phone);
    expect(html).toContain(DEMO_PASSWORD);
    expect(html).toContain("Sign in");
  });
});
