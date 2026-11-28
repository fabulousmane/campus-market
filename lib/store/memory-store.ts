import { seedItems, seedUsers } from "./seed";
import type { DemoUser, Item, ItemHold, Store } from "./store";

export class InMemoryStore implements Store {
  private readonly sessions = new Map<string, { userId: string; expiresAt: number }>();
  private readonly holds = new Map<string, { holderId: string; expiresAt: number }>();

  async listItems(): Promise<readonly Item[]> {
    return structuredClone(seedItems);
  }

  async getItem(itemId: string): Promise<Item | null> {
    const item = seedItems.find((candidate) => candidate.id === itemId);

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

  async acquireHold(itemId: string, holderId: string): Promise<ItemHold | null> {
    if (!seedItems.some((item) => item.id === itemId)) {
      return null;
    }

    const existing = this.holds.get(itemId);

    if (existing && existing.expiresAt > Date.now()) {
      return existing.holderId === holderId
        ? { holderId: existing.holderId, expiresAt: new Date(existing.expiresAt).toISOString() }
        : null;
    }

    const expiresAt = Date.now() + 900_000;
    this.holds.set(itemId, { holderId, expiresAt });

    return { holderId, expiresAt: new Date(expiresAt).toISOString() };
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
