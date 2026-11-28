import { seedItems, seedUsers } from "./seed";
import type { DemoUser, Item, Store } from "./store";

interface RedisStoreOptions {
  keyPrefix?: string;
}

interface RedisReply<T> {
  result: T;
  error?: string;
}

export class RedisStore implements Store {
  private readonly url: string;
  private readonly token: string;
  private readonly keyPrefix: string;

  constructor(options: RedisStoreOptions = {}) {
    const url = process.env.REDIS_REST_URL;
    const token = process.env.REDIS_REST_TOKEN;

    if (!url || !token) {
      throw new Error("Redis store requires REDIS_REST_URL and REDIS_REST_TOKEN.");
    }

    this.url = url;
    this.token = token;
    this.keyPrefix = options.keyPrefix ?? process.env.REDIS_KEY_PREFIX ?? "campus-market";
  }

  async listItems(): Promise<readonly Item[]> {
    return this.readSeeded("items", seedItems);
  }

  async listUsers(): Promise<readonly DemoUser[]> {
    return this.readSeeded("users", seedUsers);
  }

  async findUserByPhone(phone: string): Promise<DemoUser | null> {
    const users = await this.listUsers();

    return users.find((user) => user.phone === phone) ?? null;
  }

  async createSession(sessionId: string, userId: string, ttlSeconds: number): Promise<void> {
    await this.command([
      "SET",
      `${this.keyPrefix}:sessions:${sessionId}`,
      userId,
      "EX",
      String(ttlSeconds)
    ]);
  }

  async getUserForSession(sessionId: string): Promise<DemoUser | null> {
    const userId = await this.command<string | null>([
      "GET",
      `${this.keyPrefix}:sessions:${sessionId}`
    ]);

    if (userId === null) {
      return null;
    }

    const users = await this.listUsers();

    return users.find((user) => user.id === userId) ?? null;
  }

  private async readSeeded<T>(name: string, seed: readonly T[]): Promise<readonly T[]> {
    const key = `${this.keyPrefix}:${name}`;
    const existing = await this.command<string | null>(["GET", key]);

    if (existing !== null) {
      return JSON.parse(existing) as T[];
    }

    await this.command(["SET", key, JSON.stringify(seed), "NX"]);
    const initialized = await this.command<string | null>(["GET", key]);

    if (initialized === null) {
      throw new Error(`Redis seed initialization failed for ${name}.`);
    }

    return JSON.parse(initialized) as T[];
  }

  private async command<T>(command: string[]): Promise<T> {
    const response = await fetch(this.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(command)
    });

    if (!response.ok) {
      throw new Error(`Redis request failed with HTTP ${response.status}.`);
    }

    const reply = (await response.json()) as RedisReply<T>;

    if (reply.error) {
      throw new Error(`Redis command failed: ${reply.error}`);
    }

    return reply.result;
  }
}
