import Link from "next/link";

type MarketplaceStatus = "all" | "Listed" | "Held" | "Sold";

interface MarketplaceHeaderProps {
  activeHoldCount: number;
  selectedStatus?: MarketplaceStatus;
  viewerName: string | null;
}

const statusFilters: { label: string; value: MarketplaceStatus }[] = [
  { label: "All items", value: "all" },
  { label: "Available", value: "Listed" },
  { label: "On hold", value: "Held" },
  { label: "Sold", value: "Sold" }
];

export default function MarketplaceHeader({
  activeHoldCount,
  selectedStatus = "all",
  viewerName
}: MarketplaceHeaderProps) {
  return (
    <header className="market-topbar">
      <div className="market-topbar-inner">
        <Link aria-label="Campus Market home" className="market-brand" href="/">
          <span aria-hidden="true" className="brand-mark">CM</span>
          <span className="brand-name">
            <span>Campus</span>
            <strong>Market</strong>
          </span>
        </Link>
        <nav aria-label="Marketplace status filters" className="market-filter-nav">
          {statusFilters.map((filter) => (
            <Link
              aria-current={filter.value === selectedStatus ? "page" : undefined}
              className="filter-pill"
              href={filter.value === "all" ? "/" : `/?status=${filter.value}`}
              key={filter.value}
            >
              {filter.label}
            </Link>
          ))}
        </nav>
        <div className="market-account-area">
          <span aria-label={`${activeHoldCount} active holds`} className="hold-indicator">
            Holds <strong>{activeHoldCount}</strong>
          </span>
          {viewerName
            ? (
              <span aria-label={`Signed in: ${viewerName}`} className="account-pill signed-in-pill">
                <span className="account-prefix">Signed in: </span>{viewerName}
              </span>
            )
            : <Link className="account-pill" href="/sign-in">Sign in</Link>}
        </div>
      </div>
    </header>
  );
}
