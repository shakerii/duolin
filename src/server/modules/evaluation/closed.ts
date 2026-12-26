import {
  fillInTheBlankAnswerSchema,
  fillInTheBlankContentSchema,
  multipleChoiceAnswerSchema,
  multipleChoiceContentSchema,
  type FillInTheBlankLearnerAnswer,
  type MultipleChoiceLearnerAnswer,
} from "@/server/modules/content/card-types";
import { normalizeText } from "@/server/modules/content/normalize";
import {
  EVALUATION_LOGIC_VERSION,
  average,
  clampScore,
  type PracticeEvaluationResult,
  type SelectedRubric,
} from "./contract";

export function evaluateMultipleChoice(input: {
  content: unknown;
  expectedAnswer: unknown;
  answer: MultipleChoiceLearnerAnswer;
  rubric: SelectedRubric;
  suggestedNextObjectiveId: string | null;
}): PracticeEvaluationResult {
  const content = multipleChoiceContentSchema.parse(input.content);
  const expected = multipleChoiceAnswerSchema.parse(input.expectedAnswer);
  const selected = content.options.find((option) => option.id === input.answer.optionId);
  const correctOption = content.options.find((option) => option.id === expected.correctOptionId);
  const correct = Boolean(selected) && input.answer.optionId === expected.correctOptionId;
  const score = correct ? 1 : 0;
  const confidence = selected ? 0.95 : 0.7;

  const dimensionScores = scoresForRubric(input.rubric, score);
  const dimensionConfidence = scoresForRubric(input.rubric, confidence);

  return {
    overallScore: score,
    dimensionScores,
    dimensionConfidence,
    supportingEvidence: [
      selected
        ? `The learner selected option ${selected.id}.`
        : "The learner did not select a listed option.",
    ],
    detectedErrors: correct
      ? []
      : [selected ? "The selected option is not supported by the prompt." : "No valid option was selected."],
    suggestedCorrections: correct
      ? []
      : [correctOption ? `The supported choice is: ${correctOption.text}` : "Review the prompt and choose the supported option."],
    positiveObservations: correct ? ["The selected answer matches the source material."] : [],
    learnerFeedback: correct
      ? "That choice matches the prompt."
      : "That choice does not match the prompt. Compare it with the details in the question.",
    suggestedNextObjectiveId: input.suggestedNextObjectiveId,
    evaluatorKind: "DETERMINISTIC",
    provider: null,
    model: null,
    promptVersion: null,
    rubricVersion: input.rubric.version,
    evaluationLogicVersion: EVALUATION_LOGIC_VERSION,
    unofficialExamScore: input.rubric.unofficialExamScore,
    frameworkConfigId: input.rubric.frameworkConfigId,
    appliedGoalIds: input.rubric.appliedGoalIds,
    unofficialDisclaimer: input.rubric.unofficialDisclaimer,
    modality: "RECOGNITION",
    evaluatorConfidence: confidence,
  };
}

export function evaluateFillInTheBlank(input: {
  content: unknown;
  expectedAnswer: unknown;
  answer: FillInTheBlankLearnerAnswer;
  rubric: SelectedRubric;
  suggestedNextObjectiveId: string | null;
}): PracticeEvaluationResult {
  const content = fillInTheBlankContentSchema.parse(input.content);
  const expected = fillInTheBlankAnswerSchema.parse(input.expectedAnswer);
  const provided = new Map(input.answer.blanks.map((blank) => [blank.id, blank.value]));

  let correctCount = 0;
  let exactCount = 0;
  const errors: string[] = [];
  const corrections: string[] = [];
  const observations: string[] = [];

  for (const blank of expected.blanks) {
    const value = provided.get(blank.id) ?? "";
    const normalized = normalizeText(value);
    const accepted = blank.acceptedAnswers.map((candidate) => normalizeText(candidate));
    const exact = blank.acceptedAnswers.some((candidate) => candidate.trim() === value.trim());
    const matched = accepted.includes(normalized);

    if (matched) {
      correctCount += 1;
      observations.push(`Blank ${blank.id} matches an accepted form.`);
    } else {
      errors.push(
        value.trim()
          ? `Blank ${blank.id} does not match an accepted form.`
          : `Blank ${blank.id} was left empty.`,
      );
      corrections.push(`For ${blank.id}, an accepted answer is "${blank.acceptedAnswers[0]}".`);
    }
    if (exact) {
      exactCount += 1;
    }
  }

  const total = expected.blanks.length || content.blanks.length || 1;
  const accuracy = clampScore(correctCount / total);
  const formControl = clampScore(exactCount / total);
  const dimensionScores: Record<string, number> = {};
  const dimensionConfidence: Record<string, number> = {};

  for (const dimension of input.rubric.dimensions) {
    if (dimension.id === "form-control") {
      dimensionScores[dimension.id] = formControl;
    } else if (dimension.id === "grammar" || dimension.id === "vocabulary") {
      dimensionScores[dimension.id] = accuracy;
    } else {
      dimensionScores[dimension.id] = accuracy;
    }
    dimensionConfidence[dimension.id] = 0.9;
  }

  const overallScore = average(Object.values(dimensionScores));
  const complete = correctCount === total;

  return {
    overallScore,
    dimensionScores,
    dimensionConfidence,
    supportingEvidence: [
      `${correctCount} of ${total} blanks matched an accepted answer.`,
    ],
    detectedErrors: errors,
    suggestedCorrections: corrections,
    positiveObservations: observations,
    learnerFeedback: complete
      ? "Each blank matches an accepted form."
      : "Some blanks need a different form. Check tense, agreement, and the missing words.",
    suggestedNextObjectiveId: input.suggestedNextObjectiveId,
    evaluatorKind: "DETERMINISTIC",
    provider: null,
    model: null,
    promptVersion: null,
    rubricVersion: input.rubric.version,
    evaluationLogicVersion: EVALUATION_LOGIC_VERSION,
    unofficialExamScore: input.rubric.unofficialExamScore,
    frameworkConfigId: input.rubric.frameworkConfigId,
    appliedGoalIds: input.rubric.appliedGoalIds,
    unofficialDisclaimer: input.rubric.unofficialDisclaimer,
    modality: "PRODUCTION",
    evaluatorConfidence: 0.9,
  };
}

function scoresForRubric(rubric: SelectedRubric, score: number): Record<string, number> {
  return Object.fromEntries(rubric.dimensions.map((dimension) => [dimension.id, clampScore(score)]));
}
