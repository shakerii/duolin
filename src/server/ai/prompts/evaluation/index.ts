import type { VersionedPrompt } from "../types";
import { SHORT_ANSWER_EVALUATION_PROMPT } from "./short-answer.v1";

export function getShortAnswerEvaluationPrompt(): VersionedPrompt {
  return SHORT_ANSWER_EVALUATION_PROMPT;
}
