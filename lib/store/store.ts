export interface Item {
  id: string;
  title: string;
  priceNaira: number;
  sellerId: string;
  sellerName: string;
  sellerContact: string;
  sold: boolean;
  confirmedBuyerId?: string;
}

export interface DemoUser {
  id: string;
  name: string;
  phone: string;
}

export interface ItemHold {
  holderId: string;
  expiresAt: string;
}

export type PurchaseResult =
  | { status: "completed"; item: Item; balanceNaira: number }
  | { status: "insufficient_funds"; balanceNaira: number; priceNaira: number }
  | { status: "not_available" };

export interface Store {
  listItems(): Promise<readonly Item[]>;
  listUsers(): Promise<readonly DemoUser[]>;
  getItem(itemId: string): Promise<Item | null>;
  getHold(itemId: string): Promise<ItemHold | null>;
  getLastHold(itemId: string): Promise<ItemHold | null>;
  acquireHold(itemId: string, holderId: string): Promise<ItemHold | null>;
  releaseHold(itemId: string, holderId: string): Promise<boolean>;
  markItemSold(itemId: string): Promise<Item | null>;
  confirmBuyer(itemId: string, buyerId: string): Promise<Item | null>;
  getWalletBalance(userId: string): Promise<number>;
  completePurchase(itemId: string, buyerId: string): Promise<PurchaseResult>;
  updateItem(
    itemId: string,
    changes: Pick<Item, "title" | "priceNaira">
  ): Promise<Item | null>;
  removeItem(itemId: string): Promise<boolean>;
  findUserByPhone(phone: string): Promise<DemoUser | null>;
  createSession(sessionId: string, userId: string, ttlSeconds: number): Promise<void>;
  getUserForSession(sessionId: string): Promise<DemoUser | null>;
}
