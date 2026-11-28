import Link from "next/link";
import SignInForm from "../sign-in-form";
import { DEMO_PASSWORD } from "../../lib/rules/auth";
import { getStore } from "../api/_lib/store";

export const dynamic = "force-dynamic";

export default async function SignInPage() {
  const users = await getStore().listUsers();

  return (
    <main className="sign-in-page">
      <Link className="back-link" href="/">← Back to Campus Market</Link>
      <SignInForm demoPhone={users[0].phone} demoPassword={DEMO_PASSWORD} />
    </main>
  );
}
