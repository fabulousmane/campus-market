import type { Item, ItemHold } from "../store/store";

export type ItemStatus = "Listed" | "Held" | "Sold";

export interface BrowseViewer {
  viewerId?: string;
  now: Date;
}

export interface BrowseItem {
  id: string;
  title: string;
  priceNaira: number;
  sellerName: string;
  status: ItemStatus;
  sellerContact?: string;
  buyerConfirmed?: boolean;
}

export function itemStatus(sold: boolean, holdExpiresAt: Date | string | null, now: Date): ItemStatus {
  if (sold) {
    return "Sold";
  }

  if (holdExpiresAt !== null && new Date(holdExpiresAt).getTime() > now.getTime()) {
    return "Held";
  }

  return "Listed";
}

export function projectItem(
  item: Item & Partial<ItemHold>,
  viewer: BrowseViewer
): BrowseItem {
  const hasLiveHold = Boolean(
    item.holderId &&
    item.expiresAt &&
    new Date(item.expiresAt).getTime() > viewer.now.getTime()
  );
  const result: BrowseItem = {
    id: item.id,
    title: item.title,
    priceNaira: item.priceNaira,
    sellerName: item.sellerName,
    status: itemStatus(item.sold, item.expiresAt ?? null, viewer.now)
  };

  if (viewer.viewerId === item.sellerId || (hasLiveHold && viewer.viewerId === item.holderId)) {
    result.sellerContact = item.sellerContact;
  }

  if (viewer.viewerId === item.sellerId && item.confirmedBuyerId) {
    result.buyerConfirmed = true;
  }

  return result;
}

export function browseItems(
  items: readonly Item[],
  now = new Date(),
  holds: ReadonlyMap<string, ItemHold> = new Map(),
  viewerId?: string
): BrowseItem[] {
  return items.map((item) => projectItem(
    { ...item, ...holds.get(item.id) },
    { now, viewerId }
  ));
}
