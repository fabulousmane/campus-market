import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { projectItem } from "../../../lib/rules/browse";
import { getAuthenticatedUser } from "../../api/_lib/session";
import { getStore } from "../../api/_lib/store";
import ItemActions from "../item-actions";
import HoldPanel from "../hold-panel";
import MarketplaceHeader from "../../marketplace-header";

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
  const [item, hold, cookieStore] = await Promise.all([
    store.getItem(id),
    store.getHold(id),
    cookies()
  ]);

  if (!item) {
    notFound();
  }

  const now = new Date();
  const viewer = await getAuthenticatedUser(store, new Request("http://localhost", {
    headers: { Cookie: cookieStore.getAll().map(({ name, value }) => `${name}=${value}`).join("; ") }
  }));
  const projection = projectItem({ ...item, ...hold }, {
    viewerId: viewer?.id,
    now
  });
  const activeHoldCount = viewer && hold?.holderId === viewer.id && Date.parse(hold.expiresAt) > now.getTime()
    ? 1
    : 0;
  const initialWalletBalance = viewer && activeHoldCount > 0
    ? await store.getWalletBalance(viewer.id)
    : null;

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <MarketplaceHeader
        activeHoldCount={activeHoldCount}
        viewerName={viewer?.name ?? null}
      />
      <main className="item-detail-page" id="main-content">
        <Link className="back-link" href="/">← Back to Campus Market</Link>
        <div className="item-detail-layout">
          <article className="item-detail-card">
            <div className="detail-meta">
              <p className="eyebrow">Campus listing · Student seller</p>
              <span className="item-id">Campus item · {item.id}</span>
            </div>
            <h1>{projection.title}</h1>
            <p className="seller-name">Sold by {projection.sellerName}</p>
            <div className="detail-price-row">
              <p className="detail-price money-text">{naira.format(projection.priceNaira)}</p>
            </div>
            <p className="detail-copy">
              Reserve this campus listing for 15 minutes while you decide.
            </p>
          </article>
          <aside aria-label="Purchase options" className="buy-box">
            <HoldPanel
              initialNow={now.getTime()}
              initialHold={hold && Date.parse(hold.expiresAt) > now.getTime() ? hold : null}
              itemId={item.id}
              isSeller={viewer?.id === item.sellerId}
              sellerContact={projection.sellerContact}
              status={projection.status}
              viewerId={viewer?.id ?? null}
            />
            <ItemActions
              buyerConfirmed={projection.buyerConfirmed ?? false}
              initialWalletBalance={initialWalletBalance}
              initialPrice={item.priceNaira}
              initialTitle={item.title}
              isHolder={Boolean(
                hold &&
                Date.parse(hold.expiresAt) > now.getTime() &&
                viewer?.id === hold.holderId
              )}
              isSeller={viewer?.id === item.sellerId}
              itemId={item.id}
              purchaseConfirmed={item.confirmedBuyerId === viewer?.id}
              sold={item.sold}
            />
          </aside>
        </div>
      </main>
    </>
  );
}
