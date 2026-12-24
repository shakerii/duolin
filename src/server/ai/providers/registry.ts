import { getEnv } from "@/lib/env";
import { MockLLMProvider } from "./mock-provider";
import type { LLMProvider } from "./types";

export function getLLMProvider(): LLMProvider {
  const env = getEnv();
  const wantsOpenAI = env.AI_PROVIDER === "openai" && Boolean(env.OPENAI_API_KEY);

  if (wantsOpenAI) {
    // Live OpenAI adapter is added when generation/evaluation phases start.
    console.warn("OpenAI provider requested but adapter is not implemented yet; using mock.");
  }

  return new MockLLMProvider();
}
