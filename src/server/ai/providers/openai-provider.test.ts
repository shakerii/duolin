import { describe, expect, it, vi } from "vitest";
import { OpenAILLMProvider } from "./openai-provider";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("OpenAILLMProvider", () => {
  it("sends chat completions to the configured base URL", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse({
        model: "gpt-4.1-mini",
        choices: [{ message: { content: "Hello" } }],
        usage: { prompt_tokens: 4, completion_tokens: 1 },
      }),
    );

    const provider = new OpenAILLMProvider({
      apiKey: "test-key",
      baseUrl: "https://api.gapgpt.ir/v1",
      defaultModel: "gpt-4.1-mini",
      embeddingModel: "text-embedding-3-small",
      fetchImpl,
    });

    const result = await provider.generateText({
      prompt: "Say hello",
      system: "Be brief.",
    });

    expect(result).toMatchObject({
      text: "Hello",
      provider: "openai",
      model: "gpt-4.1-mini",
      inputTokens: 4,
      outputTokens: 1,
    });
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://api.gapgpt.ir/v1/chat/completions",
      expect.objectContaining({
        method: "POST",
      }),
    );
  });

  it("parses structured JSON through the provided schema parser", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse({
        choices: [{ message: { content: '{"ok":true}' } }],
      }),
    );

    const provider = new OpenAILLMProvider({
      apiKey: "test-key",
      baseUrl: "https://api.gapgpt.ir/v1/",
      defaultModel: "gpt-4.1-mini",
      embeddingModel: "text-embedding-3-small",
      fetchImpl,
    });

    await expect(
      provider.generateStructured({
        prompt: "return ok",
        schemaName: "test.ok.v1",
        parse: (value) => {
          if (!value || typeof value !== "object" || !("ok" in value)) {
            throw new Error("invalid");
          }
          return value as { ok: boolean };
        },
      }),
    ).resolves.toMatchObject({
      data: { ok: true },
      provider: "openai",
      model: "gpt-4.1-mini",
    });
  });

  it("returns embeddings from the compatible embeddings endpoint", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse({
        data: [{ embedding: [0.1, 0.2, 0.3] }],
      }),
    );

    const provider = new OpenAILLMProvider({
      apiKey: "test-key",
      baseUrl: "https://api.gapgpt.ir/v1",
      defaultModel: "gpt-4.1-mini",
      embeddingModel: "text-embedding-3-small",
      fetchImpl,
    });

    await expect(provider.generateEmbedding({ input: "past tense" })).resolves.toMatchObject({
      embedding: [0.1, 0.2, 0.3],
      provider: "openai",
      model: "text-embedding-3-small",
    });
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://api.gapgpt.ir/v1/embeddings",
      expect.objectContaining({ method: "POST" }),
    );
  });
});
