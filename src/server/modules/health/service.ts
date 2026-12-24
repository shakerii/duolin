import { pingRedis } from "@/server/cache/redis";
import { getPrisma } from "@/server/db/client";
import { getLLMProvider } from "@/server/ai/providers/registry";

export type HealthStatus = {
  status: "ok" | "degraded";
  app: "duolin";
  checks: {
    database: "up" | "down";
    redis: "up" | "down";
    aiProvider: string;
  };
};

export async function getHealthStatus(): Promise<HealthStatus> {
  let database: "up" | "down" = "down";
  let redis: "up" | "down" = "down";

  try {
    await getPrisma().$queryRaw`SELECT 1`;
    database = "up";
  } catch {
    database = "down";
  }

  try {
    redis = (await pingRedis()) ? "up" : "down";
  } catch {
    redis = "down";
  }

  return {
    status: database === "up" && redis === "up" ? "ok" : "degraded",
    app: "duolin",
    checks: {
      database,
      redis,
      aiProvider: getLLMProvider().id,
    },
  };
}
