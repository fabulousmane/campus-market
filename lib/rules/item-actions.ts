import { appError, type AppError } from "./errors";
import type { Item, ItemHold } from "../store/store";

export function markSoldIssue(item: Item, sellerId: string): AppError | null {
  return item.sellerId === sellerId
    ? null
    : appError("NOT_SELLER", "Only the seller can mark this item sold.");
}

export function confirmIssue(
  item: Item,
  hold: ItemHold | null,
  buyerId: string,
  now: Date
): AppError | null {
  if (!hold) {
    return appError("NOT_HOLDER", "Only the current holder can confirm this purchase.");
  }

  if (hold.holderId !== buyerId) {
    return appError("NOT_HOLDER", "Only the current holder can confirm this purchase.");
  }

  if (Date.parse(hold.expiresAt) <= now.getTime()) {
    return appError("HOLD_EXPIRED", "The hold has expired.");
  }

  if (item.sold) {
    return appError("ITEM_SOLD", "This item has already been sold.");
  }

  return null;
}

export function editItemIssue(item: Item, sellerId: string): AppError | null {
  if (item.sellerId !== sellerId) {
    return appError("NOT_SELLER", "Only the seller can edit this item.");
  }

  return item.sold
    ? appError("ITEM_SOLD", "A sold item cannot be edited.")
    : null;
}

export function removeItemIssue(item: Item, sellerId: string): AppError | null {
  if (item.sellerId !== sellerId) {
    return appError("NOT_SELLER", "Only the seller can remove this item.");
  }

  return item.sold
    ? appError("ITEM_SOLD", "A sold item cannot be removed.")
    : null;
}
