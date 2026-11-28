interface SignInFormProps {
  demoPhone: string;
  demoPassword: string;
  initialError?: string;
}

export default function SignInForm({
  demoPhone,
  demoPassword,
  initialError = ""
}: SignInFormProps) {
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
        data-demo-sign-in="true"
        method="post"
      >
        <label htmlFor="phone">Demo phone number</label>
        <input
          autoComplete="off"
          id="phone"
          inputMode="tel"
          maxLength={32}
          name="phone"
          required
          type="tel"
        />
        <label htmlFor="password">Shared demo password</label>
        <input
          autoComplete="off"
          id="password"
          maxLength={128}
          name="password"
          required
          type="password"
        />
        <p
          className="form-error"
          hidden={!initialError}
          id="sign-in-error"
          role="alert"
        >
          {initialError}
        </p>
        <button className="primary-button" type="submit">
          Sign in to browse
        </button>
      </form>
      <script defer src="/sign-in.js" />
    </section>
  );
}
