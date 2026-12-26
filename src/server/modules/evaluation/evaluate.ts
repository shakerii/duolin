import type { CardType, GoalCategory, PrismaClient } from "@/generated/prisma/client";
import type { LLMProvider } from "@/server/ai/providers/types";
import {
  isPracticeableCardType,
  parseLearnerAnswer,
  type FillInTheBlankLearnerAnswer,
  type MultipleChoiceLearnerAnswer,
  type ShortAnswerLearnerAnswer,
} from "@/server/modules/content/card-types";
import { DomainError } from "@/server/modules/errors";
import { evaluateFillInTheBlank, evaluateMultipleChoice } from "./closed";
import type { PracticeEvaluationResult } from "./contract";
import { evaluateShortAnswer } from "./open";
import { selectRubric, type RubricGoalFramework } from "./rubrics";

export type EvaluatePracticeInput = {
  prisma: PrismaClient;
  provider: LLMProvider;
  userId: string;
  cardType: CardType;
  languageName: string;
  instructions: string;
  scenario: string | null;
  content: unknown;
  expectedAnswer: unknown;
  cardRubric: unknown;
  answer: unknown;
  skillSlugs: string[];
  objectives: Array<{ id: string; slug: string; title: string }>;
  goalCategories: GoalCategory[];
  frameworks?: RubricGoalFramework[];
};

export async function evaluatePracticeAnswer(
  input: EvaluatePracticeInput,
): Promise<PracticeEvaluationResult> {
  if (!isPracticeableCardType(input.cardType)) {
    throw new DomainError("VALIDATION", "That card type cannot be practiced yet.");
  }

  let answer;
  try {
    answer = parseLearnerAnswer(input.cardType, input.answer);
  } catch {
    throw new DomainError("VALIDATION", "The answer does not match this card type.");
  }

  const rubric = selectRubric({
    cardType: input.cardType,
    cardRubric: input.cardRubric,
    skillSlugs: input.skillSlugs,
    objectiveTitles: input.objectives.map((objective) => objective.title),
    goalCategories: input.goalCategories,
    frameworks: input.frameworks,
  });
  const suggestedNextObjectiveId = input.objectives[0]?.id ?? null;
  const objectiveSlugById = new Map(input.objectives.map((objective) => [objective.id, objective.slug]));

  if (input.cardType === "MULTIPLE_CHOICE") {
    return evaluateMultipleChoice({
      content: input.content,
      expectedAnswer: input.expectedAnswer,
      answer: answer as MultipleChoiceLearnerAnswer,
      rubric,
      suggestedNextObjectiveId,
    });
  }

  if (input.cardType === "FILL_IN_THE_BLANK") {
    return evaluateFillInTheBlank({
      content: input.content,
      expectedAnswer: input.expectedAnswer,
      answer: answer as FillInTheBlankLearnerAnswer,
      rubric,
      suggestedNextObjectiveId,
    });
  }

  return evaluateShortAnswer({
    prisma: input.prisma,
    provider: input.provider,
    userId: input.userId,
    languageName: input.languageName,
    instructions: input.instructions,
    scenario: input.scenario,
    content: input.content,
    expectedAnswer: input.expectedAnswer,
    answer: answer as ShortAnswerLearnerAnswer,
    rubric,
    objectiveTitles: input.objectives.map((objective) => objective.title),
    suggestedNextObjectiveId,
    objectiveSlugById,
  });
}
