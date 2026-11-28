import { afterAll, describe } from "vitest";
import { RedisStore } from "../lib/store/redis-store";
import { defineHoldContract } from "./contracts/hold.contract";

const redisConfigured = Boolean(process.env.REDIS_REST_URL && process.env.REDIS_REST_TOKEN);
const keyPrefix = `campus-market:hold-contract:${crypto.randomUUID()}`;

describe.skipIf(!redisConfigured)("Redis hold contract", () => {
  const itemIds = defineHoldContract(() => new RedisStore({ keyPrefix }));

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
          ...Array.from(itemIds, (itemId) => [
            `${keyPrefix}:hold:${itemId}`,
            `${keyPrefix}:last-hold:${itemId}`
          ]).flat()
        ])
      });

      if (!response.ok) {
        throw new Error(`Redis hold test cleanup failed with HTTP ${response.status}.`);
      }

      const reply = (await response.json()) as { error?: string };

      if (reply.error) {
        throw new Error(`Redis hold test cleanup failed: ${reply.error}`);
      }
    }
  });
});
