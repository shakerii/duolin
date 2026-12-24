import { describe, expect, it } from "vitest";
import type { AppEnv } from "@/lib/env";
import { resolveLLMProviderId } from "./registry";

const baseEnv: AppEnv = {
  NODE_ENV: "development",
  NEXT_PUBLIC_APP_URL: "http://localhost:3000",
  REDIS_URL: "redis://localhost:6380",
  BETTER_AUTH_SECRET: "replace-with-a-long-random-secret",
  BETTER_AUTH_URL: "http://localhost:3000",
  AI_PROVIDER: "mock",
  OPENAI_BASE_URL: "https://api.gapgpt.ir/v1",
  OPENAI_MODEL: "gpt-4.1-mini",
  OPENAI_EMBEDDING_MODEL: "text-embedding-3-small",
  STORAGE_DRIVER: "local",
  STORAGE_LOCAL_PATH: "./storage",
};

describe("resolveLLMProviderId", () => {
  it("uses the mock provider in tests", () => {
    expect(
      resolveLLMProviderId({
        ...baseEnv,
        NODE_ENV: "test",
        AI_PROVIDER: "openai",
        OPENAI_API_KEY: "test-key",
      }),
    ).toBe("mock");
  });

  it("uses OpenAI when a key is configured outside tests", () => {
    expect(
      resolveLLMProviderId({
        ...baseEnv,
        AI_PROVIDER: "openai",
        OPENAI_API_KEY: "test-key",
      }),
    ).toBe("openai");
  });

  it("falls back to mock when the OpenAI key is missing", () => {
    expect(
      resolveLLMProviderId({
        ...baseEnv,
        AI_PROVIDER: "openai",
      }),
    ).toBe("mock");
  });
});
