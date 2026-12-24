import { parseJsonPayload } from "./json";
import type {
  EmbeddingRequest,
  EmbeddingResult,
  LLMProvider,
  StructuredGenerationRequest,
  StructuredGenerationResult,
  TextGenerationRequest,
  TextGenerationResult,
} from "./types";

const DEFAULT_TIMEOUT_MS = 30_000;
const RETRYABLE_STATUSES = new Set([429, 500, 502, 503, 504]);

export type OpenAIProviderOptions = {
  apiKey: string;
  baseUrl: string;
  defaultModel: string;
  embeddingModel: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
};

type ChatCompletionResponse = {
  model?: string;
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
  };
};

type EmbeddingResponse = {
  data?: Array<{
    embedding?: number[];
  }>;
};

export class OpenAILLMProvider implements LLMProvider {
  readonly id = "openai";

  constructor(private readonly options: OpenAIProviderOptions) {}

  async generateText(request: TextGenerationRequest): Promise<TextGenerationResult> {
    const model = request.model ?? this.options.defaultModel;
    const body = await this.post<ChatCompletionResponse>("/chat/completions", {
      model,
      messages: this.buildMessages(request.prompt, request.system),
    });

    const text = body.choices?.[0]?.message?.content;
    if (!text) {
      throw new Error("OpenAI provider returned an empty completion.");
    }

    return {
      text,
      provider: this.id,
      model: body.model ?? model,
      inputTokens: body.usage?.prompt_tokens,
      outputTokens: body.usage?.completion_tokens,
    };
  }

  async generateStructured<T>(
    request: StructuredGenerationRequest<T>,
  ): Promise<StructuredGenerationResult<T>> {
    const model = request.model ?? this.options.defaultModel;
    const system = [request.system, "Respond with a single JSON object and no markdown."]
      .filter(Boolean)
      .join("\n\n");

    const body = await this.post<ChatCompletionResponse>("/chat/completions", {
      model,
      messages: this.buildMessages(request.prompt, system),
      response_format: { type: "json_object" },
    });

    const text = body.choices?.[0]?.message?.content;
    if (!text) {
      throw new Error(`OpenAI provider returned empty structured output for ${request.schemaName}.`);
    }

    return {
      data: request.parse(parseJsonPayload(text)),
      provider: this.id,
      model: body.model ?? model,
      inputTokens: body.usage?.prompt_tokens,
      outputTokens: body.usage?.completion_tokens,
    };
  }

  async generateEmbedding(request: EmbeddingRequest): Promise<EmbeddingResult> {
    const model = request.model ?? this.options.embeddingModel;
    const body = await this.post<EmbeddingResponse>("/embeddings", {
      model,
      input: request.input,
    });

    const embedding = body.data?.[0]?.embedding;
    if (!embedding?.length) {
      throw new Error("OpenAI provider returned an empty embedding.");
    }

    return {
      embedding,
      provider: this.id,
      model,
      inputTokens: undefined,
    };
  }

  private buildMessages(prompt: string, system?: string) {
    return [
      ...(system ? [{ role: "system" as const, content: system }] : []),
      { role: "user" as const, content: prompt },
    ];
  }

  private async post<T>(path: string, payload: unknown): Promise<T> {
    const url = `${this.options.baseUrl.replace(/\/$/, "")}${path}`;
    const timeoutMs = this.options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    const fetchImpl = this.options.fetchImpl ?? fetch;

    let lastError: Error | undefined;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const response = await fetchImpl(url, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${this.options.apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });

        if (!response.ok) {
          const error = new Error(`OpenAI provider request failed with status ${response.status}.`);
          if (attempt === 0 && RETRYABLE_STATUSES.has(response.status)) {
            lastError = error;
            continue;
          }
          throw error;
        }

        return (await response.json()) as T;
      } catch (error) {
        const normalized = error instanceof Error ? error : new Error("OpenAI provider request failed.");
        if (attempt === 0 && normalized.name === "AbortError") {
          lastError = new Error("OpenAI provider request timed out.");
          continue;
        }
        throw normalized;
      } finally {
        clearTimeout(timeout);
      }
    }

    throw lastError ?? new Error("OpenAI provider request failed.");
  }
}
