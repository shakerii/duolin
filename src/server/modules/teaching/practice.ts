import { normalizeText } from "@/server/modules/content/normalize";

export const TEACHING_UNDERSTOOD_THRESHOLD = 0.7;

export function scoreTeachingPractice(input: {
  answer: string;
  expectedAnswer: string;
  acceptedAnswers: string[];
}): { score: number; understood: boolean; feedback: string } {
  const normalized = normalizeText(input.answer);
  if (!normalized) {
    return {
      score: 0,
      understood: false,
      feedback: "Write a short answer so the concept check can be scored.",
    };
  }

  const accepted = [...new Set([input.expectedAnswer, ...input.acceptedAnswers])]
    .map((candidate) => normalizeText(candidate))
    .filter(Boolean);

  if (accepted.includes(normalized)) {
    return {
      score: 1,
      understood: true,
      feedback: "That check matches the concept. You can continue to the next card.",
    };
  }

  const contained = accepted.some(
    (candidate) =>
      candidate.length >= 8 && (normalized.includes(candidate) || candidate.includes(normalized)),
  );
  if (contained) {
    return {
      score: 0.65,
      understood: false,
      feedback: `That is close. A complete form is: ${input.expectedAnswer}`,
    };
  }

  return {
    score: 0,
    understood: false,
    feedback: `The check is not complete yet. Compare your answer with: ${input.expectedAnswer}`,
  };
}
