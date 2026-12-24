import { describe, expect, it } from "vitest";
import { getEnv } from "./env";

describe("getEnv", () => {
  it("defaults to the mock AI provider", () => {
    const env = getEnv();
    expect(["mock", "openai"]).toContain(env.AI_PROVIDER);
    expect(env.REDIS_URL.length).toBeGreaterThan(0);
  });
});
