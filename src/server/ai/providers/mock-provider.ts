import type {
  EmbeddingRequest,
  LLMProvider,
  StructuredGenerationRequest,
  TextGenerationRequest,
  TextGenerationResult,
} from "./types";

function hashToUnitVector(input: string, dimensions = 8): number[] {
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

export class MockLLMProvider implements LLMProvider {
  readonly id = "mock";

  async generateText(request: TextGenerationRequest): Promise<TextGenerationResult> {
    return {
      text: `mock:${request.prompt.slice(0, 80)}`,
      provider: this.id,
      model: request.model ?? "mock-text",
      inputTokens: request.prompt.length,
      outputTokens: 8,
    };
  }

  async generateStructured<T>(request: StructuredGenerationRequest<T>): Promise<T> {
    throw new Error(
      `MockLLMProvider.generateStructured requires a fixture for schema "${request.schemaName}"`,
    );
  }

  async generateEmbedding(request: EmbeddingRequest): Promise<number[]> {
    return hashToUnitVector(request.input);
  }
}
