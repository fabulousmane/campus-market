import { afterAll, describe } from "vitest";
import { RedisStore } from "../lib/store/redis-store";
import { defineCapstoneContract } from "./contracts/capstone.contract";

const redisConfigured = Boolean(process.env.REDIS_REST_URL && process.env.REDIS_REST_TOKEN);
const keyPrefix = `campus-market:capstone-contract:${crypto.randomUUID()}`;

describe.skipIf(!redisConfigured)("Requirements 1-12 Redis contract", () => {
  const sessionIds = defineCapstoneContract(() => new RedisStore({ keyPrefix }));

  afterAll(async () => {
    const url = process.env.REDIS_REST_URL;
    const token = process.env.REDIS_REST_TOKEN;

    if (url && token) {
      const keys = [
        `${keyPrefix}:items`,
        `${keyPrefix}:users`,
        ...sessionIds.map((sessionId) => `${keyPrefix}:sessions:${sessionId}`),
        ...Array.from({ length: 12 }, (_, index) => [
          `${keyPrefix}:hold:item-${index + 1}`,
          `${keyPrefix}:last-hold:item-${index + 1}`
        ]).flat()
      ];
      for (let offset = 0; offset < keys.length; offset += 50) {
        const response = await fetch(url, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify(["DEL", ...keys.slice(offset, offset + 50)])
        });

        if (!response.ok) {
          throw new Error(`Redis capstone cleanup failed with HTTP ${response.status}.`);
        }

        const reply = (await response.json()) as { error?: string };

        if (reply.error) {
          throw new Error(`Redis capstone cleanup failed: ${reply.error}`);
        }
      }
    }
  });
});
