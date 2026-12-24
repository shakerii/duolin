import { describe, expect, it } from "vitest";
import { MockLLMProvider } from "./mock-provider";

describe("MockLLMProvider", () => {
  it("returns deterministic text for a prompt", async () => {
    const provider = new MockLLMProvider();
    const result = await provider.generateText({ prompt: "Explain past tense" });

    expect(result.provider).toBe("mock");
    expect(result.text).toContain("Explain past tense");
  });

  it("returns a normalized embedding of fixed length", async () => {
    const provider = new MockLLMProvider();
    const embedding = await provider.generateEmbedding({ input: "past tense consistency" });
    const magnitude = Math.sqrt(embedding.reduce((sum, value) => sum + value * value, 0));

    expect(embedding).toHaveLength(8);
    expect(magnitude).toBeCloseTo(1, 5);
  });

  it("rejects structured generation without a fixture", async () => {
    const provider = new MockLLMProvider();

    await expect(
      provider.generateStructured({
        prompt: "generate card",
        schemaName: "card.multiple-choice.v1",
        parse: (value) => value,
      }),
    ).rejects.toThrow(/fixture/);
  });
});
