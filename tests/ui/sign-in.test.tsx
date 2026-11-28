import { createElement } from "react";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DEMO_PASSWORD } from "../../lib/rules/auth";
import { seedUsers } from "../../lib/store/seed";
import SignInForm from "../../app/sign-in-form";
import SignInPage from "../../app/sign-in/page";

describe("sign-in screen", () => {
  it("shows fake credentials and submits through the hydrated sign-in form", () => {
    const html = renderToStaticMarkup(createElement(SignInForm, {
      demoPhone: seedUsers[0].phone,
      demoPassword: DEMO_PASSWORD
    }));

    expect(html).toContain(seedUsers[0].phone);
    expect(html).toContain(DEMO_PASSWORD);
    expect(html).toContain("Demo credentials");
    expect(html).toContain('action="/api/auth/login"');
    expect(html).toContain('method="post"');
    expect(html).not.toContain("sign-in.js");
  });

  it("uses the same-origin login API in the hydrated form", () => {
    const source = readFileSync("app/sign-in-form.tsx", "utf8");

    expect(source).toContain('"use client"');
    expect(source).toContain("onSubmit={submit}");
    expect(source).toContain('fetch("/api/auth/login"');
    expect(source).not.toContain("<script");
  });

  it("renders the sign-in screen with the visible demo credentials", async () => {
    const html = renderToStaticMarkup(await SignInPage());

    expect(html).toContain(seedUsers[0].phone);
    expect(html).toContain(DEMO_PASSWORD);
    expect(html).toContain("Sign in");
  });
});
