import type { ConnectionOptions } from "bullmq";

export function getQueueConnection(): ConnectionOptions {
  return {
    url: process.env.REDIS_URL ?? "redis://localhost:6380",
    maxRetriesPerRequest: null,
  };
}
