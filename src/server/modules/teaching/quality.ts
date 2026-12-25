import { normalizeText } from "@/server/modules/content/normalize";
import type { TeachingExplanationPayload } from "@/server/ai/schemas/teaching";

export function assertTeachingExplanationQuality(payload: TeachingExplanationPayload): TeachingExplanationPayload {
  const prompt = normalizeText(payload.practice.prompt);
  const answers = [payload.practice.expectedAnswer, ...payload.practice.acceptedAnswers]
    .map((answer) => normalizeText(answer))
    .filter((answer) => answer.length >= 8);

  if (answers.some((answer) => prompt.includes(answer))) {
    throw new Error("Teaching practice prompt must not include the expected answer.");
  }

  return payload;
}
