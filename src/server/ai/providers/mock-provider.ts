import { buildMockStructuredOutput } from "@/server/ai/mock-card-fixtures";
import type {
  EmbeddingRequest,
  EmbeddingResult,
  LLMProvider,
  StructuredGenerationRequest,
  StructuredGenerationResult,
  TextGenerationRequest,
  TextGenerationResult,
} from "./types";

export const MOCK_EMBEDDING_DIMENSIONS = 1536;
export const MOCK_EMBEDDING_MODEL = "mock-embedding";

function hashToUnitVector(input: string, dimensions = MOCK_EMBEDDING_DIMENSIONS): number[] {
  const values = Array.from({ length: dimensions }, (_, index) => {
    let hash = 0;
    const source = `${input}:${index}`;
    for (let i = 0; i < source.length; i += 1) {
      hash = (hash * 31 + source.charCodeAt(i)) >>> 0;
    }
    return (hash % 1000) / 1000;
  });

  const magnitude = Math.sqrt(values.reduce((sum, value) => sum + value * value, 0)) || 1;
  return values.map((value) => value / magnitude);
}

export type MockStructuredFixture =
  | unknown
  | ((request: StructuredGenerationRequest<unknown>) => unknown);

export class MockLLMProvider implements LLMProvider {
  readonly id = "mock";

  constructor(
    private readonly options: {
      fixtures?: Record<string, MockStructuredFixture>;
      embeddingFor?: (input: string) => number[];
    } = {},
  ) {}

  async generateText(request: TextGenerationRequest): Promise<TextGenerationResult> {
    return {
      text: `mock:${request.prompt.slice(0, 80)}`,
      provider: this.id,
      model: request.model ?? "mock-text",
      inputTokens: request.prompt.length,
      outputTokens: 8,
    };
  }

  async generateStructured<T>(
    request: StructuredGenerationRequest<T>,
  ): Promise<StructuredGenerationResult<T>> {
    const fixture = this.options.fixtures?.[request.schemaName];
    const raw =
      fixture === undefined
        ? buildMockStructuredOutput(request.schemaName, request.prompt)
        : typeof fixture === "function"
          ? fixture(request as StructuredGenerationRequest<unknown>)
          : fixture;

    if (raw === undefined) {
      throw new Error(
        `MockLLMProvider.generateStructured requires a fixture for schema "${request.schemaName}"`,
      );
    }

    return {
      data: request.parse(raw),
      provider: this.id,
      model: request.model ?? "mock-structured",
      inputTokens: request.prompt.length,
      outputTokens: 32,
    };
  }

  async generateEmbedding(request: EmbeddingRequest): Promise<EmbeddingResult> {
    return {
      embedding: this.options.embeddingFor?.(request.input) ?? hashToUnitVector(request.input),
      provider: this.id,
      model: request.model ?? MOCK_EMBEDDING_MODEL,
      inputTokens: request.input.length,
    };
  }
}
