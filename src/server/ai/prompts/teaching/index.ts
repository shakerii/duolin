import type { VersionedPrompt } from "../types";
import { TEACHING_EXPLANATION_PROMPT } from "./explain.v1";

export function getTeachingExplanationPrompt(): VersionedPrompt {
  return TEACHING_EXPLANATION_PROMPT;
}
