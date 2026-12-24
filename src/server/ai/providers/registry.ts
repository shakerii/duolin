import { getEnv, type AppEnv } from "@/lib/env";
import { MockLLMProvider } from "./mock-provider";
import { OpenAILLMProvider } from "./openai-provider";
import type { LLMProvider } from "./types";

export function resolveLLMProviderId(env: AppEnv): "mock" | "openai" {
  if (env.NODE_ENV === "test") {
    return "mock";
  }

  if (env.AI_PROVIDER === "openai" && env.OPENAI_API_KEY) {
    return "openai";
  }

  return "mock";
}

export function getLLMProvider(): LLMProvider {
  const env = getEnv();
  const providerId = resolveLLMProviderId(env);

  if (providerId === "openai" && env.OPENAI_API_KEY) {
    return new OpenAILLMProvider({
      apiKey: env.OPENAI_API_KEY,
      baseUrl: env.OPENAI_BASE_URL,
      defaultModel: env.OPENAI_MODEL,
      embeddingModel: env.OPENAI_EMBEDDING_MODEL,
    });
  }

  if (env.AI_PROVIDER === "openai" && env.NODE_ENV !== "test") {
    console.warn("OpenAI provider requested without OPENAI_API_KEY; using mock.");
  }

  return new MockLLMProvider();
}
