import { afterAll, describe } from "vitest";
import { RedisStore } from "../lib/store/redis-store";
import { defineItemActionsContract } from "./contracts/item-actions.contract";

const redisConfigured = Boolean(process.env.REDIS_REST_URL && process.env.REDIS_REST_TOKEN);
const keyPrefixes: string[] = [];

function createStore() {
  const keyPrefix = `campus-market:item-actions:${crypto.randomUUID()}`;

  keyPrefixes.push(keyPrefix);

  return new RedisStore({ keyPrefix });
}

describe.skipIf(!redisConfigured)("Redis item actions contract", () => {
  defineItemActionsContract(createStore);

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
          ...keyPrefixes.flatMap((keyPrefix) => [
            `${keyPrefix}:items`,
            `${keyPrefix}:users`,
            ...["item-1", "item-2", "item-3", "item-4", "item-5"].flatMap((itemId) => [
              `${keyPrefix}:hold:${itemId}`,
              `${keyPrefix}:last-hold:${itemId}`
            ]),
            `${keyPrefix}:wallet:wallet-buyer`,
            `${keyPrefix}:wallet:wallet-race-buyer`
          ])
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
