import { seedItems, seedUsers } from "./seed";
import type { DemoUser, Item, ItemHold, PurchaseResult, Store } from "./store";

const INITIAL_WALLET_BALANCE = 10_000;

interface RedisStoreOptions {
  keyPrefix?: string;
}

interface RedisReply<T> {
  result: T;
  error?: string;
}

const MARK_ITEM_SOLD_SCRIPT = `
local stored = redis.call('GET', KEYS[1])
if not stored then return nil end
local items = cjson.decode(stored)
for _, item in ipairs(items) do
  if item.id == ARGV[1] then
    item.sold = true
    redis.call('SET', KEYS[1], cjson.encode(items))
    return cjson.encode(item)
  end
end
return nil
`;

const UPDATE_ITEM_SCRIPT = `
local stored = redis.call('GET', KEYS[1])
if not stored then return nil end
local items = cjson.decode(stored)
for _, item in ipairs(items) do
  if item.id == ARGV[1] then
    if item.sold then return nil end
    item.title = ARGV[2]
    item.priceNaira = tonumber(ARGV[3])
    redis.call('SET', KEYS[1], cjson.encode(items))
    return cjson.encode(item)
  end
end
return nil
`;

const REMOVE_ITEM_SCRIPT = `
local stored = redis.call('GET', KEYS[1])
if not stored then return nil end
local items = cjson.decode(stored)
for index, item in ipairs(items) do
  if item.id == ARGV[1] then
    if item.sold then return 'SOLD' end
    table.remove(items, index)
    redis.call('SET', KEYS[1], cjson.encode(items))
    redis.call('DEL', KEYS[2])
    redis.call('DEL', KEYS[3])
    return 'REMOVED'
  end
end
return nil
`;

const CONFIRM_BUYER_SCRIPT = `
local stored = redis.call('GET', KEYS[1])
local holdValue = redis.call('GET', KEYS[2])
if not stored or not holdValue then return nil end
local hold = cjson.decode(holdValue)
local now = redis.call('TIME')
local nowMs = tonumber(now[1]) * 1000 + math.floor(tonumber(now[2]) / 1000)
if hold.holderId ~= ARGV[2] or tonumber(hold.expiresAt) <= nowMs then return nil end
local items = cjson.decode(stored)
for _, item in ipairs(items) do
  if item.id == ARGV[1] then
    if item.sold then return nil end
    item.confirmedBuyerId = ARGV[2]
    redis.call('SET', KEYS[1], cjson.encode(items))
    return cjson.encode(item)
  end
end
return nil
`;

const COMPLETE_PURCHASE_SCRIPT = `
local stored = redis.call('GET', KEYS[1])
if not stored then return cjson.encode({status = 'not_available'}) end
local items = cjson.decode(stored)
local item = nil
for _, candidate in ipairs(items) do
  if candidate.id == ARGV[1] then item = candidate; break end
end
if not item then return cjson.encode({status = 'not_available'}) end
local walletValue = redis.call('GET', KEYS[3])
local balance = tonumber(walletValue) or 10000
if item.sold then
  if item.confirmedBuyerId == ARGV[2] then
    return cjson.encode({status = 'completed', item = item, balanceNaira = balance})
  end
  return cjson.encode({status = 'not_available'})
end
local holdValue = redis.call('GET', KEYS[2])
if not holdValue then return cjson.encode({status = 'not_available'}) end
local hold = cjson.decode(holdValue)
local now = redis.call('TIME')
local nowMs = tonumber(now[1]) * 1000 + math.floor(tonumber(now[2]) / 1000)
if hold.holderId ~= ARGV[2] or tonumber(hold.expiresAt) <= nowMs then
  return cjson.encode({status = 'not_available'})
end
if balance < item.priceNaira then
  return cjson.encode({
    status = 'insufficient_funds',
    balanceNaira = balance,
    priceNaira = item.priceNaira
  })
end
balance = balance - item.priceNaira
item.sold = true
item.confirmedBuyerId = ARGV[2]
redis.call('SET', KEYS[3], tostring(balance))
redis.call('SET', KEYS[1], cjson.encode(items))
redis.call('DEL', KEYS[2])
redis.call('DEL', KEYS[4])
return cjson.encode({status = 'completed', item = item, balanceNaira = balance})
`;

const RELEASE_HOLD_SCRIPT = `
local value = redis.call('GET', KEYS[1])
if not value then return 0 end
local hold = cjson.decode(value)
local now = redis.call('TIME')
local nowMs = tonumber(now[1]) * 1000 + math.floor(tonumber(now[2]) / 1000)
if tonumber(hold.expiresAt) <= nowMs then return 0 end
if hold.holderId ~= ARGV[1] then return 0 end
redis.call('DEL', KEYS[1])
local lastHoldValue = redis.call('GET', KEYS[2])
if lastHoldValue then
  local lastHold = cjson.decode(lastHoldValue)
  if lastHold.holderId == ARGV[1] then redis.call('DEL', KEYS[2]) end
end
return 1
`;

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

  async getItem(itemId: string): Promise<Item | null> {
    const items = await this.listItems();

    return items.find((item) => item.id === itemId) ?? null;
  }

  async getHold(itemId: string): Promise<ItemHold | null> {
    const key = `${this.keyPrefix}:hold:${itemId}`;
    const result = await this.command<[string, number] | null>([
      "EVAL",
      "local value = redis.call('GET', KEYS[1]); if not value then return nil end; local ttl = redis.call('PTTL', KEYS[1]); if ttl <= 0 then return nil end; local record = cjson.decode(value); local now = redis.call('TIME'); local nowMs = tonumber(now[1]) * 1000 + math.floor(tonumber(now[2]) / 1000); if tonumber(record.expiresAt) <= nowMs then return nil end; return {value, ttl}",
      "1",
      key
    ]);

    if (!result || result.length !== 2 || result[1] <= 0) {
      return null;
    }

    const record = JSON.parse(result[0]) as { holderId: string; expiresAt: number };

    return {
      holderId: record.holderId,
      expiresAt: new Date(record.expiresAt).toISOString()
    };
  }

  async getLastHold(itemId: string): Promise<ItemHold | null> {
    const value = await this.command<string | null>([
      "GET",
      `${this.keyPrefix}:last-hold:${itemId}`
    ]);

    if (value === null) {
      return null;
    }

    const record = JSON.parse(value) as { holderId: string; expiresAt: number };

    return {
      holderId: record.holderId,
      expiresAt: new Date(record.expiresAt).toISOString()
    };
  }

  async acquireHold(itemId: string, holderId: string): Promise<ItemHold | null> {
    const result = await this.command<[string, number] | null>([
      "EVAL",
      "local stored = redis.call('GET', KEYS[1]); if not stored then return nil end; local items = cjson.decode(stored); local found = false; for _, item in ipairs(items) do if item.id == ARGV[1] then found = true; if item.sold then return nil end; break end end; if not found then return nil end; local now = redis.call('TIME'); local nowMs = tonumber(now[1]) * 1000 + math.floor(tonumber(now[2]) / 1000); local existing = redis.call('GET', KEYS[2]); if existing then local record = cjson.decode(existing); if tonumber(record.expiresAt) > nowMs then if record.holderId == ARGV[2] then return {existing, redis.call('PTTL', KEYS[2])} end; return nil end; redis.call('DEL', KEYS[2]) end; local expiresAt = nowMs + 900000; local value = cjson.encode({holderId = ARGV[2], expiresAt = expiresAt}); local acquired = redis.call('SET', KEYS[2], value, 'NX', 'EX', 900); if not acquired then return nil end; redis.call('SET', KEYS[3], value, 'EX', 1800); return {value, redis.call('PTTL', KEYS[2])}",
      "3",
      `${this.keyPrefix}:items`,
      `${this.keyPrefix}:hold:${itemId}`,
      `${this.keyPrefix}:last-hold:${itemId}`,
      itemId,
      holderId
    ]);

    if (!result || result.length !== 2 || result[1] <= 0) {
      return null;
    }

    const record = JSON.parse(result[0]) as { holderId: string; expiresAt: number };

    return {
      holderId: record.holderId,
      expiresAt: new Date(record.expiresAt).toISOString()
    };
  }

  async releaseHold(itemId: string, holderId: string): Promise<boolean> {
    const result = await this.command<number>([
      "EVAL",
      RELEASE_HOLD_SCRIPT,
      "2",
      `${this.keyPrefix}:hold:${itemId}`,
      `${this.keyPrefix}:last-hold:${itemId}`,
      holderId
    ]);

    return result === 1;
  }

  async markItemSold(itemId: string): Promise<Item | null> {
    return this.mutateItem(MARK_ITEM_SOLD_SCRIPT, itemId);
  }

  async confirmBuyer(itemId: string, buyerId: string): Promise<Item | null> {
    const result = await this.command<string | null>([
      "EVAL",
      CONFIRM_BUYER_SCRIPT,
      "2",
      `${this.keyPrefix}:items`,
      `${this.keyPrefix}:hold:${itemId}`,
      itemId,
      buyerId
    ]);

    return result ? JSON.parse(result) as Item : null;
  }

  async getWalletBalance(userId: string): Promise<number> {
    const key = `${this.keyPrefix}:wallet:${userId}`;
    const current = await this.command<string | null>(["GET", key]);

    if (current !== null) {
      return Number(current);
    }

    await this.command(["SET", key, String(INITIAL_WALLET_BALANCE), "NX"]);
    const initialized = await this.command<string | null>(["GET", key]);

    if (initialized === null) {
      throw new Error("Redis wallet initialization failed.");
    }

    return Number(initialized);
  }

  async completePurchase(itemId: string, buyerId: string): Promise<PurchaseResult> {
    const result = await this.command<string>([
      "EVAL",
      COMPLETE_PURCHASE_SCRIPT,
      "4",
      `${this.keyPrefix}:items`,
      `${this.keyPrefix}:hold:${itemId}`,
      `${this.keyPrefix}:wallet:${buyerId}`,
      `${this.keyPrefix}:last-hold:${itemId}`,
      itemId,
      buyerId
    ]);

    return JSON.parse(result) as PurchaseResult;
  }

  async updateItem(
    itemId: string,
    changes: Pick<Item, "title" | "priceNaira">
  ): Promise<Item | null> {
    return this.mutateItem(UPDATE_ITEM_SCRIPT, itemId, changes.title, String(changes.priceNaira));
  }

  async removeItem(itemId: string): Promise<boolean> {
    const result = await this.command<string | null>([
      "EVAL",
      REMOVE_ITEM_SCRIPT,
      "3",
      `${this.keyPrefix}:items`,
      `${this.keyPrefix}:hold:${itemId}`,
      `${this.keyPrefix}:last-hold:${itemId}`,
      itemId
    ]);

    return result === "REMOVED";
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

  private async mutateItem(
    script: string,
    itemId: string,
    ...arguments_: string[]
  ): Promise<Item | null> {
    const result = await this.command<string | null>([
      "EVAL",
      script,
      "1",
      `${this.keyPrefix}:items`,
      itemId,
      ...arguments_
    ]);

    return result ? JSON.parse(result) as Item : null;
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
