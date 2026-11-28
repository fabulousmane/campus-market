import Link from "next/link";
import SignInForm from "../sign-in-form";
import { DEMO_PASSWORD } from "../../lib/rules/auth";
import { getStore } from "../api/_lib/store";

export const dynamic = "force-dynamic";

interface SignInPageProps {
  searchParams?: Promise<{ error?: string }>;
}

export default async function SignInPage({ searchParams }: SignInPageProps = {}) {
  const users = await getStore().listUsers();
  const params = searchParams ? await searchParams : {};
  const initialError = params.error === "INVALID_LOGIN"
    ? "The demo phone number or password is not correct."
    : params.error === "INVALID_INPUT"
      ? "The sign-in request is not valid. Please try again."
      : "";

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <main className="sign-in-page" id="main-content">
        <Link className="back-link" href="/">← Back to Campus Market</Link>
        <SignInForm
          demoPhone={users[0].phone}
          demoPassword={DEMO_PASSWORD}
          initialError={initialError}
        />
      </main>
    </>
  );
}
