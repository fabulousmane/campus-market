import { appError, type AppError } from "./errors";
import type { Item, ItemHold } from "../store/store";

export interface HoldSuccess {
  ok: true;
  hold: ItemHold;
}

export interface HoldFailure {
  ok: false;
  error: AppError;
}

export type HoldResult = HoldSuccess | HoldFailure;

export function isLiveHold(hold: ItemHold | null, now: Date): hold is ItemHold {
  return Boolean(hold && Date.parse(hold.expiresAt) > now.getTime());
}

export function holdIssue(
  item: Item,
  buyerId: string,
  currentHold: ItemHold | null = null,
  now = new Date()
): AppError | null {
  if (item.sold) {
    return appError("ITEM_SOLD", "This item has already been sold.");
  }

  if (item.sellerId === buyerId) {
    return appError("CANNOT_HOLD_OWN", "You cannot hold your own item.");
  }

  if (isLiveHold(currentHold, now) && currentHold.holderId !== buyerId) {
    return appError("ALREADY_HELD", "Another buyer currently holds this item.");
  }

  return null;
}

export function holdAcquisitionResult(
  item: Item,
  buyerId: string,
  hold: ItemHold | null,
  now = new Date()
): HoldResult {
  if (item.sold) {
    return { ok: false, error: appError("ITEM_SOLD", "This item has already been sold.") };
  }

  if (item.sellerId === buyerId) {
    return { ok: false, error: appError("CANNOT_HOLD_OWN", "You cannot hold your own item.") };
  }

  if (!hold) {
    return {
      ok: false,
      error: appError("ALREADY_HELD", "Another buyer currently holds this item.")
    };
  }

  if (hold.holderId !== buyerId && isLiveHold(hold, now)) {
    return {
      ok: false,
      error: appError("ALREADY_HELD", "Another buyer currently holds this item.")
    };
  }

  return { ok: true, hold };
}
