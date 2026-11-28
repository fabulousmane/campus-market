import { afterAll, describe } from "vitest";
import { RedisStore } from "../lib/store/redis-store";
import { defineItemActionsContract } from "./contracts/item-actions.contract";

const redisConfigured = Boolean(process.env.REDIS_REST_URL && process.env.REDIS_REST_TOKEN);
const keyPrefix = `campus-market:item-actions:${crypto.randomUUID()}`;

describe.skipIf(!redisConfigured)("Redis item actions contract", () => {
  defineItemActionsContract(() => new RedisStore({ keyPrefix }));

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
          `${keyPrefix}:hold:item-4`,
          `${keyPrefix}:last-hold:item-4`,
          `${keyPrefix}:hold:item-5`,
          `${keyPrefix}:last-hold:item-5`
        ])
      });

      if (!response.ok) {
        throw new Error(`Redis item actions cleanup failed with HTTP ${response.status}.`);
      }

      const reply = (await response.json()) as { error?: string };

      if (reply.error) {
        throw new Error(`Redis item actions cleanup failed: ${reply.error}`);
      }
    }
  });
});
