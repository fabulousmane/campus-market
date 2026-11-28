import { InMemoryStore } from "../../../lib/store/memory-store";
import { RedisStore } from "../../../lib/store/redis-store";
import type { Store } from "../../../lib/store/store";

const storeRegistry = globalThis as typeof globalThis & { campusMarketStore?: Store };

export function getStore(): Store {
  if (!storeRegistry.campusMarketStore) {
    const hasRedisUrl = Boolean(process.env.REDIS_REST_URL);
    const hasRedisToken = Boolean(process.env.REDIS_REST_TOKEN);

    if (hasRedisUrl !== hasRedisToken) {
      throw new Error("Configure both REDIS_REST_URL and REDIS_REST_TOKEN.");
    }

    if (hasRedisUrl && hasRedisToken) {
      storeRegistry.campusMarketStore = new RedisStore();
    } else if (process.env.NODE_ENV === "production") {
      throw new Error("Redis environment variables are required in production.");
    } else {
      storeRegistry.campusMarketStore = new InMemoryStore();
    }
  }

  return storeRegistry.campusMarketStore;
}
