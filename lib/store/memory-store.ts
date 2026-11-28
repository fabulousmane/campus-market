import { seedItems, seedUsers } from "./seed";
import type { DemoUser, Item, Store } from "./store";

export class InMemoryStore implements Store {
  private readonly sessions = new Map<string, { userId: string; expiresAt: number }>();

  async listItems(): Promise<readonly Item[]> {
    return structuredClone(seedItems);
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
