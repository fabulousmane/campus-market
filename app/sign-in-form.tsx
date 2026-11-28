"use client";

import { useState, type FormEvent } from "react";

interface SignInFormProps {
  demoPhone: string;
  demoPassword: string;
  initialError?: string;
}

interface LoginResponse {
  error?: {
    code: string;
    message: string;
  };
}

export default function SignInForm({
  demoPhone,
  demoPassword,
  initialError = ""
}: SignInFormProps) {
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(initialError);
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, password })
      });
      const body = await response.json() as LoginResponse;

      if (!response.ok) {
        setError(body.error?.message ?? "Sign-in failed. Please try again.");
        return;
      }

      window.location.assign("/");
    } catch {
      setError("Unable to reach the demo right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="sign-in-card" aria-labelledby="sign-in-title">
      <p className="eyebrow">Demo access</p>
      <h1 id="sign-in-title">Sign in</h1>
      <p className="sign-in-copy">
        This presentation uses invented accounts only. No real phone numbers or passwords.
      </p>
      <aside className="demo-credentials" aria-label="Demo credentials">
        <strong>Demo credentials</strong>
        <span>Phone: {demoPhone}</span>
        <span>Password: {demoPassword}</span>
      </aside>
      <form
        action="/api/auth/login"
        className="sign-in-form"
        method="post"
        onSubmit={submit}
      >
        <label htmlFor="phone">Demo phone number</label>
        <input
          autoComplete="off"
          id="phone"
          inputMode="tel"
          maxLength={32}
          name="phone"
          onChange={(event) => setPhone(event.target.value)}
          required
          type="tel"
          value={phone}
        />
        <label htmlFor="password">Shared demo password</label>
        <input
          autoComplete="off"
          id="password"
          maxLength={128}
          name="password"
          onChange={(event) => setPassword(event.target.value)}
          required
          type="password"
          value={password}
        />
        <p
          className="form-error"
          hidden={!error}
          id="sign-in-error"
          role="alert"
        >
          {error}
        </p>
        <button className="primary-button" disabled={submitting} type="submit">
          {submitting ? "Signing in…" : "Sign in to browse"}
        </button>
      </form>
    </section>
  );
}
