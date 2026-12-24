export type TextGenerationRequest = {
  prompt: string;
  system?: string;
  model?: string;
};

export type TextGenerationResult = {
  text: string;
  provider: string;
  model: string;
  inputTokens?: number;
  outputTokens?: number;
};

export type StructuredGenerationRequest<T> = {
  prompt: string;
  system?: string;
  model?: string;
  schemaName: string;
  parse: (value: unknown) => T;
};

export type StructuredGenerationResult<T> = {
  data: T;
  provider: string;
  model: string;
  inputTokens?: number;
  outputTokens?: number;
};

export type EmbeddingRequest = {
  input: string;
  model?: string;
};

export type EmbeddingResult = {
  embedding: number[];
  provider: string;
  model: string;
  inputTokens?: number;
};

export interface LLMProvider {
  readonly id: string;
  generateText(request: TextGenerationRequest): Promise<TextGenerationResult>;
  generateStructured<T>(request: StructuredGenerationRequest<T>): Promise<StructuredGenerationResult<T>>;
  generateEmbedding(request: EmbeddingRequest): Promise<EmbeddingResult>;
}

export type TTSRequest = {
  text: string;
  locale: string;
  voice?: string;
};

export type AudioResult = {
  mimeType: string;
  bytes: Uint8Array;
};

export interface TTSProvider {
  readonly id: string;
  synthesize(request: TTSRequest): Promise<AudioResult>;
}

export type STTRequest = {
  audio: Uint8Array;
  mimeType: string;
  locale?: string;
};

export type TranscriptionResult = {
  text: string;
  confidence: number;
  provider: string;
};

export interface STTProvider {
  readonly id: string;
  transcribe(request: STTRequest): Promise<TranscriptionResult>;
}
