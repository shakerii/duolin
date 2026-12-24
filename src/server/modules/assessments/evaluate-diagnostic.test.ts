import { describe, expect, it } from "vitest";
import { evaluateDiagnosticAnswer } from "./evaluate-diagnostic";
import { selectNextDiagnosticItem } from "./select-item";

describe("evaluateDiagnosticAnswer", () => {
  it("scores closed items deterministically", () => {
    const result = evaluateDiagnosticAnswer({
      cardType: "READING",
      content: {
        prompt: "When does it close?",
        options: [
          { id: "a", text: "2 p.m." },
          { id: "b", text: "6 p.m." },
        ],
      },
      expected: { correctOptionId: "b" },
      answer: { optionId: "b" },
    });

    expect(result.overallScore).toBe(1);
    expect(result.modality).toBe("RECOGNITION");
  });

  it("scores production samples from length and keywords", () => {
    const result = evaluateDiagnosticAnswer({
      cardType: "WRITING",
      content: { prompt: "Write a note", minWords: 5 },
      expected: { keywords: ["meeting", "tomorrow"], minWords: 5 },
      answer: { text: "I missed the meeting because I was ill and can talk tomorrow." },
    });

    expect(result.overallScore).toBeGreaterThan(0.6);
    expect(result.modality).toBe("PRODUCTION");
  });
});

describe("selectNextDiagnosticItem", () => {
  it("samples the least-covered top-level skill and adapts difficulty", () => {
    const selected = selectNextDiagnosticItem(
      [
        { cardId: "r1", topLevelSkill: "reading", difficulty: 3, topicSlug: "daily-life" },
        { cardId: "r2", topLevelSkill: "reading", difficulty: 7, topicSlug: "workplace" },
        { cardId: "s1", topLevelSkill: "speaking", difficulty: 4, topicSlug: "daily-life" },
        { cardId: "w1", topLevelSkill: "writing", difficulty: 4, topicSlug: "workplace" },
      ],
      {
        usedCardIds: ["r1"],
        skillCounts: { speaking: 0, writing: 0, reading: 1, listening: 0 },
        lastScoreBySkill: { reading: 1 },
        usedTopics: ["daily-life"],
      },
    );

    expect(selected?.topLevelSkill).toBe("speaking");
    const readingFollowUp = selectNextDiagnosticItem(
      [
        { cardId: "r1", topLevelSkill: "reading", difficulty: 3, topicSlug: "daily-life" },
        { cardId: "r2", topLevelSkill: "reading", difficulty: 7, topicSlug: "workplace" },
      ],
      {
        usedCardIds: ["r1"],
        skillCounts: { speaking: 2, writing: 2, reading: 1, listening: 2 },
        lastScoreBySkill: { reading: 1 },
        usedTopics: ["daily-life"],
      },
    );
    expect(readingFollowUp?.cardId).toBe("r2");
  });
});
