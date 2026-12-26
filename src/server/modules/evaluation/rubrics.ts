import type { CardType, GoalCategory } from "@/generated/prisma/client";
import type { ActiveGoalFramework } from "@/server/modules/goals/frameworks";
import {
  FILL_IN_THE_BLANK_RUBRIC_VERSION,
  MULTIPLE_CHOICE_RUBRIC_VERSION,
  SHORT_ANSWER_RUBRIC_VERSION,
  UNASSESSABLE_BY_CARD_TYPE,
  type RubricDimension,
  type SelectedRubric,
} from "./contract";

const DEFAULT_DIMENSIONS: Record<"MULTIPLE_CHOICE" | "FILL_IN_THE_BLANK" | "SHORT_ANSWER", RubricDimension[]> =
  {
    MULTIPLE_CHOICE: [
      { id: "recognition", label: "Recognition" },
      { id: "accuracy", label: "Accuracy" },
    ],
    FILL_IN_THE_BLANK: [
      { id: "accuracy", label: "Accuracy" },
      { id: "form-control", label: "Form control" },
    ],
    SHORT_ANSWER: [
      { id: "task-achievement", label: "Task achievement" },
      { id: "clarity", label: "Clarity" },
    ],
  };

const SKILL_DIMENSIONS: Record<string, RubricDimension> = {
  grammar: { id: "grammar", label: "Grammar" },
  "grammar.tenses": { id: "grammar", label: "Grammar" },
  "grammar.articles": { id: "grammar", label: "Grammar" },
  "grammar.prepositions": { id: "grammar", label: "Grammar" },
  "grammar.conditionals": { id: "grammar", label: "Grammar" },
  "grammar.relative-clauses": { id: "grammar", label: "Grammar" },
  "grammar.word-order": { id: "grammar", label: "Grammar" },
  "grammar.modality": { id: "grammar", label: "Grammar" },
  vocabulary: { id: "vocabulary", label: "Vocabulary" },
  "vocabulary.range": { id: "vocabulary", label: "Vocabulary" },
  "vocabulary.collocation": { id: "vocabulary", label: "Vocabulary" },
  "vocabulary.precision": { id: "vocabulary", label: "Vocabulary" },
  "writing.grammar": { id: "grammar", label: "Grammar" },
  "writing.lexis": { id: "vocabulary", label: "Vocabulary" },
  "writing.task-achievement": { id: "task-achievement", label: "Task achievement" },
};

export type RubricGoalFramework = Pick<
  ActiveGoalFramework,
  | "configId"
  | "goalId"
  | "goalName"
  | "category"
  | "priority"
  | "slug"
  | "skillSlugs"
  | "rubrics"
  | "unofficialScoreMapping"
  | "isCustom"
>;

export function selectRubric(input: {
  cardType: CardType;
  cardRubric: unknown;
  skillSlugs: string[];
  objectiveTitles: string[];
  goalCategories: GoalCategory[];
  frameworks?: RubricGoalFramework[];
}): SelectedRubric {
  if (
    input.cardType !== "MULTIPLE_CHOICE" &&
    input.cardType !== "FILL_IN_THE_BLANK" &&
    input.cardType !== "SHORT_ANSWER"
  ) {
    throw new Error(`No practice rubric is registered for ${input.cardType}.`);
  }

  const blocked = new Set<string>(UNASSESSABLE_BY_CARD_TYPE[input.cardType]);
  const matching = matchingFrameworks(input.frameworks ?? [], input.skillSlugs);
  const appliedGoalIds = matching.map((framework) => framework.goalId);
  const examFramework = matching
    .filter((framework) => framework.category === "EXAM" && framework.unofficialScoreMapping)
    .sort((left, right) => right.priority - left.priority)[0];
  const customFramework = matching
    .filter((framework) => framework.isCustom)
    .sort((left, right) => right.priority - left.priority)[0];

  const dimensions = new Map<string, RubricDimension>();
  const selectedFramework = examFramework ?? (customFramework && input.cardType === "SHORT_ANSWER" ? customFramework : null);

  if (selectedFramework) {
    for (const id of selectedFramework.rubrics[input.cardType].dimensions) {
      const normalized = normalizeDimensionId(id);
      if (!blocked.has(normalized) && isAllowedDimension(input.cardType, normalized, Boolean(examFramework || customFramework))) {
        dimensions.set(normalized, { id: normalized, label: humanizeDimension(normalized) });
      }
    }
  } else {
    for (const dimension of DEFAULT_DIMENSIONS[input.cardType]) {
      dimensions.set(dimension.id, dimension);
    }

    if (input.cardType !== "MULTIPLE_CHOICE") {
      for (const slug of input.skillSlugs) {
        const extra = SKILL_DIMENSIONS[slug];
        if (extra && !blocked.has(extra.id)) {
          dimensions.set(extra.id, extra);
        }
      }
    }

    const cardDimensions = readCardDimensions(input.cardRubric);
    if (cardDimensions.length > 0) {
      for (const id of cardDimensions) {
        if (!blocked.has(id) && isAllowedDimension(input.cardType, id, false)) {
          dimensions.set(id, { id, label: humanizeDimension(id) });
        }
      }
    }
  }

  for (const id of blocked) {
    dimensions.delete(id);
  }

  if (dimensions.size === 0) {
    for (const dimension of DEFAULT_DIMENSIONS[input.cardType]) {
      dimensions.set(dimension.id, dimension);
    }
  }

  const combinedGoalNote =
    matching.length > 1
      ? `Active goals: ${matching.map((framework) => framework.goalName).join("; ")}.`
      : matching[0]
        ? `Active goal: ${matching[0].goalName}.`
        : null;

  const notes = [
    selectedFramework ? selectedFramework.rubrics[input.cardType].notes : readCardNotes(input.cardRubric),
    input.objectiveTitles.length > 0 ? `Objectives: ${input.objectiveTitles.join("; ")}` : null,
    combinedGoalNote,
    examFramework?.unofficialScoreMapping?.disclaimer ?? null,
  ]
    .filter((value): value is string => Boolean(value))
    .join(" ");

  const unofficialExamScore = Boolean(examFramework) || input.goalCategories.includes("EXAM");

  return {
    version: selectedFramework
      ? `${selectedFramework.slug}.${cardTypeVersionSuffix(input.cardType)}`
      : rubricVersionFor(input.cardType),
    dimensions: [...dimensions.values()],
    notes: notes || defaultNotes(input.cardType),
    unofficialExamScore,
    frameworkConfigId: selectedFramework?.configId ?? examFramework?.configId ?? null,
    appliedGoalIds,
    unofficialDisclaimer: examFramework?.unofficialScoreMapping?.disclaimer ?? (unofficialExamScore
      ? "Any exam-related score here is unofficial practice feedback."
      : null),
  };
}

function matchingFrameworks(frameworks: RubricGoalFramework[], skillSlugs: string[]): RubricGoalFramework[] {
  if (frameworks.length === 0) {
    return [];
  }
  return frameworks.filter((framework) => {
    if (framework.skillSlugs.length === 0 || skillSlugs.length === 0) {
      return true;
    }
    return framework.skillSlugs.some(
      (frameworkSkill) =>
        skillSlugs.includes(frameworkSkill) ||
        skillSlugs.some(
          (cardSkill) => cardSkill.startsWith(`${frameworkSkill}.`) || frameworkSkill.startsWith(`${cardSkill}.`),
        ),
    );
  });
}

function rubricVersionFor(cardType: "MULTIPLE_CHOICE" | "FILL_IN_THE_BLANK" | "SHORT_ANSWER"): string {
  if (cardType === "MULTIPLE_CHOICE") {
    return MULTIPLE_CHOICE_RUBRIC_VERSION;
  }
  if (cardType === "FILL_IN_THE_BLANK") {
    return FILL_IN_THE_BLANK_RUBRIC_VERSION;
  }
  return SHORT_ANSWER_RUBRIC_VERSION;
}

function cardTypeVersionSuffix(cardType: "MULTIPLE_CHOICE" | "FILL_IN_THE_BLANK" | "SHORT_ANSWER"): string {
  if (cardType === "MULTIPLE_CHOICE") {
    return "multiple-choice";
  }
  if (cardType === "FILL_IN_THE_BLANK") {
    return "fill-in-the-blank";
  }
  return "short-answer";
}

function defaultNotes(cardType: "MULTIPLE_CHOICE" | "FILL_IN_THE_BLANK" | "SHORT_ANSWER"): string {
  if (cardType === "MULTIPLE_CHOICE") {
    return "Score recognition and accuracy. Do not score production or pronunciation.";
  }
  if (cardType === "FILL_IN_THE_BLANK") {
    return "Score whether each blank matches an accepted form.";
  }
  return "Score whether the written response meets the task and is understandable.";
}

function readCardDimensions(cardRubric: unknown): string[] {
  if (!cardRubric || typeof cardRubric !== "object") {
    return [];
  }
  const dimensions = (cardRubric as { dimensions?: unknown }).dimensions;
  if (!Array.isArray(dimensions)) {
    return [];
  }
  return dimensions
    .filter((value): value is string => typeof value === "string")
    .map((value) => normalizeDimensionId(value))
    .filter(Boolean);
}

function readCardNotes(cardRubric: unknown): string | null {
  if (!cardRubric || typeof cardRubric !== "object") {
    return null;
  }
  const notes = (cardRubric as { notes?: unknown }).notes;
  return typeof notes === "string" && notes.trim() ? notes.trim() : null;
}

function isAllowedDimension(
  cardType: "MULTIPLE_CHOICE" | "FILL_IN_THE_BLANK" | "SHORT_ANSWER",
  id: string,
  frameworkSelected: boolean,
): boolean {
  if (cardType === "MULTIPLE_CHOICE") {
    return id === "recognition" || id === "accuracy";
  }
  if (frameworkSelected) {
    return true;
  }
  if (cardType === "FILL_IN_THE_BLANK") {
    return ["accuracy", "form-control", "grammar", "vocabulary"].includes(id);
  }
  return ["task-achievement", "clarity", "grammar", "vocabulary"].includes(id);
}

function normalizeDimensionId(id: string): string {
  return id.trim().toLowerCase().replaceAll(" ", "-");
}

function humanizeDimension(id: string): string {
  return id
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
