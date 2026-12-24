import "server-only";

import Redis from "ioredis";

const globalForRedis = globalThis as unknown as {
  redis?: Redis;
};

export function getRedis(): Redis {
  if (!globalForRedis.redis) {
    globalForRedis.redis = new Redis(process.env.REDIS_URL ?? "redis://localhost:6380", {
      maxRetriesPerRequest: null,
      lazyConnect: true,
    });
  }
  return globalForRedis.redis;
}

export async function pingRedis(): Promise<boolean> {
  const redis = getRedis();
  if (redis.status === "wait") {
    await redis.connect();
  }
  const result = await redis.ping();
  return result === "PONG";
}
