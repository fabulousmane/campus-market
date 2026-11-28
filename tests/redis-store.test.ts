import { afterAll, describe } from "vitest";
import { RedisStore } from "../lib/store/redis-store";
import { defineStoreContract } from "./contracts/store.contract";

const redisConfigured = Boolean(process.env.REDIS_REST_URL && process.env.REDIS_REST_TOKEN);
const keyPrefix = `campus-market:test:${crypto.randomUUID()}`;

describe.skipIf(!redisConfigured)("Redis store contract", () => {
  const sessionIds = defineStoreContract(() => new RedisStore({ keyPrefix }));

  afterAll(async () => {
    const url = process.env.REDIS_REST_URL;
    const token = process.env.REDIS_REST_TOKEN;

    if (url && token) {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify([
          "DEL",
          `${keyPrefix}:items`,
          `${keyPrefix}:users`,
          ...sessionIds.map((sessionId) => `${keyPrefix}:sessions:${sessionId}`)
        ])
      });

      if (!response.ok) {
        throw new Error(`Redis test cleanup failed with HTTP ${response.status}.`);
      }

      const reply = (await response.json()) as { error?: string };

      if (reply.error) {
        throw new Error(`Redis test cleanup failed: ${reply.error}`);
      }
    }
  });
});
