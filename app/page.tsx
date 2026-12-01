import Link from "next/link";
import { cookies } from "next/headers";
import { browseItems } from "../lib/rules/browse";
import { getAuthenticatedUser } from "./api/_lib/session";
import { getStore } from "./api/_lib/store";
import MarketplaceHeader from "./marketplace-header";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams?: Promise<{ status?: string }>;
}

const naira = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 0
});

export default async function Page({ searchParams }: PageProps = {}) {
  const store = getStore();
  const storedItems = await store.listItems();
  const [holds, cookieStore] = await Promise.all([
    Promise.all(storedItems.map((item) => store.getHold(item.id))),
    cookies()
  ]);
  const filters = searchParams ? await searchParams : { status: undefined };
  const viewer = await getAuthenticatedUser(store, new Request("http://localhost", {
    headers: {
      Cookie: cookieStore.getAll().map(({ name, value }) => `${name}=${value}`).join("; ")
    }
  }));
  const holdMap = new Map(
    storedItems.flatMap((item, index) => {
      const currentHold = holds[index];

      return currentHold ? [[item.id, currentHold] as const] : [];
    })
  );
  const allItems = browseItems(storedItems, new Date(), holdMap);
  const selectedStatus = ["Listed", "Held", "Sold"].includes(filters.status ?? "")
    ? filters.status as "Listed" | "Held" | "Sold"
    : "all";
  const browseList = selectedStatus === "all"
    ? allItems
    : allItems.filter((item) => item.status === selectedStatus);
  const activeHoldCount = viewer
    ? [...holdMap.values()].filter((hold) => hold.holderId === viewer.id).length
    : 0;

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <MarketplaceHeader
        activeHoldCount={activeHoldCount}
        selectedStatus={selectedStatus}
        viewerName={viewer?.name ?? null}
      />
      <main className="market-page" id="main-content">
        <section aria-labelledby="items-title" className="items-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Student listings</p>
              <h1 id="items-title">Find your next useful thing</h1>
              <p className="market-intro">Useful finds, fair prices, and a safer way to reserve.</p>
            </div>
            <span className="item-count">{browseList.length} items</span>
          </div>
          <ul className="item-grid">
            {browseList.map((item) => (
              <li className="item-card" key={item.id}>
                <div className="product-card-art" aria-hidden="true">
                  <span>Campus find</span>
                  <span className="product-spark">CM</span>
                </div>
                <div className="item-card-content">
                  <div className="item-card-top">
                    <span className={`item-status status-${item.status.toLowerCase()}`}>
                      {item.status === "Listed"
                        ? "In Stock · Available"
                        : item.status === "Held"
                          ? "Reserved · On Hold"
                          : "Out of stock"}
                    </span>
                  </div>
                  <div className="item-card-tags">
                    <span className="campus-tag">Campus listing</span>
                    <span className="seller-tag">Trusted campus seller</span>
                  </div>
                  <h2><Link className="item-title-link" href={`/items/${item.id}`}>{item.title}</Link></h2>
                  <p className="item-price money-text">{naira.format(item.priceNaira)}</p>
                  <p className="seller-name">Seller: {item.sellerName}</p>
                  <Link className="card-action" href={`/items/${item.id}`}>View listing</Link>
                </div>
              </li>
            ))}
          </ul>
          {browseList.length === 0 && (
            <p className="empty-listings">No listings match this status yet.</p>
          )}
        </section>
      </main>
    </>
  );
}
