import { afterAll, describe } from "vitest";
import { RedisStore } from "../lib/store/redis-store";
import { defineCancelHoldContract } from "./contracts/cancel-hold.contract";

const redisConfigured = Boolean(process.env.REDIS_REST_URL && process.env.REDIS_REST_TOKEN);
const keyPrefix = `campus-market:cancel-contract:${crypto.randomUUID()}`;

describe.skipIf(!redisConfigured)("Redis hold cancellation contract", () => {
  defineCancelHoldContract(() => new RedisStore({ keyPrefix }));

  afterAll(async () => {
    const url = process.env.REDIS_REST_URL;
    const token = process.env.REDIS_REST_TOKEN;

    if (url && token) {
      const keys = [
        `${keyPrefix}:items`,
        `${keyPrefix}:users`,
        ...Array.from({ length: 12 }, (_, index) => [
          `${keyPrefix}:hold:item-${index + 1}`,
          `${keyPrefix}:last-hold:item-${index + 1}`
        ]).flat()
      ];
      const response = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(["DEL", ...keys])
      });

      if (!response.ok) {
        throw new Error(`Redis cancellation cleanup failed with HTTP ${response.status}.`);
      }

      const reply = (await response.json()) as { error?: string };

      if (reply.error) {
        throw new Error(`Redis cancellation cleanup failed: ${reply.error}`);
      }
    }
  });
});
