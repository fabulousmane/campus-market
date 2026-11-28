import Link from "next/link";
import { browseItems } from "../lib/rules/browse";
import { getStore } from "./api/_lib/store";

export const dynamic = "force-dynamic";

const naira = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 0
});

export default async function Page() {
  const store = getStore();
  const storedItems = await store.listItems();
  const holds = await Promise.all(storedItems.map((item) => store.getHold(item.id)));
  const holdMap = new Map(
    storedItems.flatMap((item, index) => {
      const currentHold = holds[index];

      return currentHold ? [[item.id, currentHold] as const] : [];
    })
  );
  const browseList = browseItems(storedItems, new Date(), holdMap);

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <main className="market-page" id="main-content">
      <header className="market-header">
        <div>
          <p className="eyebrow">Second-hand, made simple</p>
          <h1>Campus Market</h1>
        </div>
        <Link className="sign-in-link" href="/sign-in">Sign in</Link>
      </header>
      <section aria-labelledby="items-title" className="items-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Student listings</p>
            <h2 id="items-title">Find your next useful thing</h2>
          </div>
          <span className="item-count">{browseList.length} items</span>
        </div>
        <ul className="item-grid">
          {browseList.map((item) => (
            <li className="item-card" key={item.id}>
              <div className="item-card-top">
                <span className={`item-status status-${item.status.toLowerCase()}`}>{item.status}</span>
              </div>
              <h3><Link className="item-title-link" href={`/items/${item.id}`}>{item.title}</Link></h3>
              <p className="item-price">{naira.format(item.priceNaira)}</p>
              <p className="seller-name">Seller: {item.sellerName}</p>
            </li>
          ))}
        </ul>
      </section>
      </main>
    </>
  );
}
