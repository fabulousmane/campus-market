import { seedItems, seedUsers } from "./seed";
import type { DemoUser, Item, ItemHold, PurchaseResult, Store } from "./store";

const INITIAL_WALLET_BALANCE = 10_000;

export class InMemoryStore implements Store {
  private readonly items: Item[] = [...structuredClone(seedItems)];
  private readonly sessions = new Map<string, { userId: string; expiresAt: number }>();
  private readonly holds = new Map<string, { holderId: string; expiresAt: number }>();
  private readonly lastHolds = new Map<string, { holderId: string; expiresAt: number }>();
  private readonly wallets = new Map<string, number>();

  async listItems(): Promise<readonly Item[]> {
    return structuredClone(this.items);
  }

  async getItem(itemId: string): Promise<Item | null> {
    const item = this.items.find((candidate) => candidate.id === itemId);

    return item ? structuredClone(item) : null;
  }

  async getHold(itemId: string): Promise<ItemHold | null> {
    const hold = this.holds.get(itemId);

    if (!hold || hold.expiresAt <= Date.now()) {
      this.holds.delete(itemId);
      return null;
    }

    return { holderId: hold.holderId, expiresAt: new Date(hold.expiresAt).toISOString() };
  }

  async getLastHold(itemId: string): Promise<ItemHold | null> {
    const hold = this.lastHolds.get(itemId);

    if (!hold || hold.expiresAt + 900_000 <= Date.now()) {
      this.lastHolds.delete(itemId);
      return null;
    }

    return { holderId: hold.holderId, expiresAt: new Date(hold.expiresAt).toISOString() };
  }

  async acquireHold(itemId: string, holderId: string): Promise<ItemHold | null> {
    const item = this.items.find((candidate) => candidate.id === itemId);

    if (!item || item.sold) {
      return null;
    }

    const existing = this.holds.get(itemId);

    if (existing && existing.expiresAt > Date.now()) {
      return existing.holderId === holderId
        ? { holderId: existing.holderId, expiresAt: new Date(existing.expiresAt).toISOString() }
        : null;
    }

    const expiresAt = Date.now() + 900_000;
    const hold = { holderId, expiresAt };
    this.holds.set(itemId, hold);
    this.lastHolds.set(itemId, hold);

    return { holderId, expiresAt: new Date(expiresAt).toISOString() };
  }

  async releaseHold(itemId: string, holderId: string): Promise<boolean> {
    const hold = this.holds.get(itemId);
    const now = Date.now();

    if (!hold || hold.expiresAt <= now || hold.holderId !== holderId) {
      if (hold && hold.expiresAt <= now) {
        this.holds.delete(itemId);
      }

      return false;
    }

    this.holds.delete(itemId);

    if (this.lastHolds.get(itemId)?.holderId === holderId) {
      this.lastHolds.delete(itemId);
    }

    return true;
  }

  async markItemSold(itemId: string): Promise<Item | null> {
    const item = this.items.find((candidate) => candidate.id === itemId);

    if (!item) {
      return null;
    }

    item.sold = true;

    return structuredClone(item);
  }

  async confirmBuyer(itemId: string, buyerId: string): Promise<Item | null> {
    const item = this.items.find((candidate) => candidate.id === itemId);
    const hold = this.holds.get(itemId);

    if (
      !item ||
      item.sold ||
      !hold ||
      hold.holderId !== buyerId ||
      hold.expiresAt <= Date.now()
    ) {
      return null;
    }

    item.confirmedBuyerId = buyerId;

    return structuredClone(item);
  }

  async getWalletBalance(userId: string): Promise<number> {
    return this.wallets.get(userId) ?? INITIAL_WALLET_BALANCE;
  }

  async completePurchase(itemId: string, buyerId: string): Promise<PurchaseResult> {
    const item = this.items.find((candidate) => candidate.id === itemId);

    if (!item) {
      return { status: "not_available" };
    }

    const balanceNaira = this.wallets.get(buyerId) ?? INITIAL_WALLET_BALANCE;

    if (item.sold) {
      return item.confirmedBuyerId === buyerId
        ? { status: "completed", item: structuredClone(item), balanceNaira }
        : { status: "not_available" };
    }

    const hold = this.holds.get(itemId);

    if (!hold || hold.expiresAt <= Date.now() || hold.holderId !== buyerId) {
      return { status: "not_available" };
    }

    if (balanceNaira < item.priceNaira) {
      return {
        status: "insufficient_funds",
        balanceNaira,
        priceNaira: item.priceNaira
      };
    }

    const remainingBalance = balanceNaira - item.priceNaira;
    this.wallets.set(buyerId, remainingBalance);
    item.sold = true;
    item.confirmedBuyerId = buyerId;
    this.holds.delete(itemId);
    this.lastHolds.delete(itemId);

    return {
      status: "completed",
      item: structuredClone(item),
      balanceNaira: remainingBalance
    };
  }

  async updateItem(
    itemId: string,
    changes: Pick<Item, "title" | "priceNaira">
  ): Promise<Item | null> {
    const item = this.items.find((candidate) => candidate.id === itemId);

    if (!item || item.sold) {
      return null;
    }

    item.title = changes.title;
    item.priceNaira = changes.priceNaira;

    return structuredClone(item);
  }

  async removeItem(itemId: string): Promise<boolean> {
    const index = this.items.findIndex((candidate) => candidate.id === itemId);

    if (index < 0 || this.items[index].sold) {
      return false;
    }

    this.items.splice(index, 1);
    this.holds.delete(itemId);
    this.lastHolds.delete(itemId);

    return true;
  }

  async listUsers(): Promise<readonly DemoUser[]> {
    return structuredClone(seedUsers);
  }

  async findUserByPhone(phone: string): Promise<DemoUser | null> {
    const user = seedUsers.find((candidate) => candidate.phone === phone);

    return user ? structuredClone(user) : null;
  }

  async createSession(sessionId: string, userId: string, ttlSeconds: number): Promise<void> {
    this.sessions.set(sessionId, {
      userId,
      expiresAt: Date.now() + ttlSeconds * 1000
    });
  }

  async getUserForSession(sessionId: string): Promise<DemoUser | null> {
    const session = this.sessions.get(sessionId);

    if (!session || session.expiresAt <= Date.now()) {
      this.sessions.delete(sessionId);
      return null;
    }

    const user = seedUsers.find((candidate) => candidate.id === session.userId);

    return user ? structuredClone(user) : null;
  }
}
