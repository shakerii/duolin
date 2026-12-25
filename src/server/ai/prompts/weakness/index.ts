import type { VersionedPrompt } from "../types";
import { WEAKNESS_INTERPRETATION_PROMPT } from "./interpret.v1";

export function getWeaknessInterpretationPrompt(): VersionedPrompt {
  return WEAKNESS_INTERPRETATION_PROMPT;
}
