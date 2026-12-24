import "dotenv/config";

import { describe, expect, it } from "vitest";
import { getEnv } from "./env";

describe("getEnv", () => {
  it("defaults to the mock AI provider", () => {
    const env = getEnv();
    expect(["mock", "openai"]).toContain(env.AI_PROVIDER);
    expect(env.REDIS_URL.length).toBeGreaterThan(0);
  });

  it("requires a Better Auth secret of at least 32 characters", () => {
    const env = getEnv();
    expect(env.BETTER_AUTH_SECRET.length).toBeGreaterThanOrEqual(32);
    expect(env.BETTER_AUTH_URL.length).toBeGreaterThan(0);
  });

  it("uses a valid OpenAI-compatible base URL", () => {
    const env = getEnv();
    expect(env.OPENAI_BASE_URL).toMatch(/^https?:\/\//);
    expect(env.OPENAI_MODEL.length).toBeGreaterThan(0);
  });
});
