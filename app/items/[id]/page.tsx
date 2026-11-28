import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { projectItem } from "../../../lib/rules/browse";
import { getAuthenticatedUser } from "../../api/_lib/session";
import { getStore } from "../../api/_lib/store";
import ItemActions from "../item-actions";
import HoldPanel from "../hold-panel";

interface ItemPageProps {
  params: Promise<{ id: string }>;
}

const naira = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 0
});

export const dynamic = "force-dynamic";

export default async function ItemPage({ params }: ItemPageProps) {
  const { id } = await params;
  const store = getStore();
  const [item, hold] = await Promise.all([store.getItem(id), store.getHold(id)]);

  if (!item) {
    notFound();
  }

  const now = new Date();
  const cookieStore = await cookies();
  const viewer = await getAuthenticatedUser(store, new Request("http://localhost", {
    headers: { Cookie: cookieStore.getAll().map(({ name, value }) => `${name}=${value}`).join("; ") }
  }));
  const projection = projectItem({ ...item, ...hold }, {
    viewerId: viewer?.id,
    now
  });

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <main className="item-detail-page" id="main-content">
        <Link className="back-link" href="/">← Back to Campus Market</Link>
        <article className="item-detail-card">
        <p className="eyebrow">Campus listing</p>
        <h1>{projection.title}</h1>
        <p className="detail-price">{naira.format(projection.priceNaira)}</p>
        <p className="seller-name">Seller: {projection.sellerName}</p>
        {projection.sellerContact && (
          <p className="contact-detail">Seller contact: {projection.sellerContact}</p>
        )}
        <HoldPanel
          initialNow={now.getTime()}
          initialHold={hold && Date.parse(hold.expiresAt) > now.getTime() ? hold : null}
          itemId={item.id}
          status={projection.status}
          viewerId={viewer?.id ?? null}
        />
        <ItemActions
          buyerConfirmed={projection.buyerConfirmed ?? false}
          initialPrice={item.priceNaira}
          initialTitle={item.title}
          isHolder={Boolean(
            hold &&
            Date.parse(hold.expiresAt) > now.getTime() &&
            viewer?.id === hold.holderId
          )}
          isSeller={viewer?.id === item.sellerId}
          itemId={item.id}
          sold={item.sold}
        />
        </article>
      </main>
    </>
  );
}
