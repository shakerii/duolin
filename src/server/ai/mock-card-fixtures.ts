type MockCardFixture = Record<string, unknown>;

function diversityToken(prompt: string): string {
  const match = prompt.match(/diversitySeed:\s*(\d+)/i);
  return match?.[1] ?? "1";
}

function difficultyFromPrompt(prompt: string): number {
  const match = prompt.match(/difficulty:\s*(\d+)/i);
  const value = match ? Number(match[1]) : 4;
  if (!Number.isFinite(value)) {
    return 4;
  }
  return Math.min(10, Math.max(0, Math.round(value)));
}

export function buildMockStructuredOutput(schemaName: string, prompt: string): unknown {
  if (schemaName === "evaluation.short-answer.v1") {
    return mockShortAnswerEvaluation(prompt);
  }

  if (schemaName === "teaching.explain.v1") {
    return mockTeachingExplanation(prompt);
  }

  if (schemaName === "weakness.interpret.v1") {
    return {
      interpretation:
        "The detector found repeated unsuccessful observations on this skill. This interpretation does not change the stored status.",
      learnerFacingReason: "Several recent attempts show the same difficulty, so the weakness remains active.",
      caution: "This is an interpretation of stored evidence, not a new diagnosis.",
    };
  }

  if (schemaName === "card-quality-check.v1") {
    return {
      approved: true,
      issues: [],
      languageOk: true,
      answerConsistent: true,
      difficultyAligned: true,
      objectiveAligned: true,
    };
  }

  const seed = diversityToken(prompt);
  const difficulty = difficultyFromPrompt(prompt);

  if (schemaName === "card-generation.multiple-choice.v1") {
    return mockMultipleChoice(seed, difficulty);
  }

  if (schemaName === "card-generation.fill-in-the-blank.v1") {
    return mockFillInTheBlank(seed, difficulty);
  }

  if (schemaName === "card-generation.short-answer.v1") {
    return mockShortAnswer(seed, difficulty);
  }

  return undefined;
}

function mockMultipleChoice(seed: string, difficulty: number): MockCardFixture {
  return {
    scenario: `A teammate asks about a delayed delivery in scenario ${seed}.`,
    context: "Short workplace exchange.",
    register: "neutral",
    instructions: "Choose the best answer.",
    difficulty,
    explanation: "The correct option matches the stated reason for the delay.",
    tags: ["generated", "mock", `seed-${seed}`],
    content: {
      prompt: `Why was the delivery delayed in scenario ${seed}?`,
      options: [
        { id: "a", text: "The supplier missed the shipping window." },
        { id: "b", text: "The office was closed for a holiday." },
        { id: "c", text: "The invoice was paid twice." },
        { id: "d", text: "The package arrived early." },
      ],
    },
    expectedAnswer: { correctOptionId: "a" },
    rubric: {
      dimensions: ["accuracy"],
      notes: "Select the option supported by the prompt.",
    },
  };
}

function mockFillInTheBlank(seed: string, difficulty: number): MockCardFixture {
  return {
    scenario: `You are writing a short status update in scenario ${seed}.`,
    context: "One missing verb form.",
    register: "neutral",
    instructions: "Fill in the blank with the correct form.",
    difficulty,
    explanation: "Past simple is used because the action finished yesterday.",
    tags: ["generated", "mock", `seed-${seed}`],
    content: {
      prompt: `Complete the sentence for scenario ${seed}.`,
      textWithBlanks: `Yesterday the team {{blank1}} the revised plan for case ${seed}.`,
      blanks: [{ id: "blank1" }],
    },
    expectedAnswer: {
      blanks: [{ id: "blank1", acceptedAnswers: ["sent", "submitted"] }],
    },
    rubric: {
      dimensions: ["grammar"],
      notes: "Accept a past-simple verb that fits the time marker.",
    },
  };
}

function extractLearnerAnswer(prompt: string): string {
  const match = prompt.match(/----- LEARNER ANSWER -----\n([\s\S]*?)\n----- END LEARNER ANSWER -----/);
  return match?.[1]?.trim() ?? "";
}

function mockShortAnswerEvaluation(prompt: string): Record<string, unknown> {
  const answer = extractLearnerAnswer(prompt);
  const words = answer.split(/\s+/).filter(Boolean).length;
  const mentionsNextStep = /\b(next|will|rerun|update|then|tomorrow)\b/i.test(answer);
  const mentionsProblem = /\b(fail|failed|delay|problem|error|missed|because)\b/i.test(answer);
  const task = words < 3 ? 0.2 : mentionsProblem && mentionsNextStep ? 0.86 : mentionsProblem || mentionsNextStep ? 0.62 : 0.45;
  const clarity = words < 3 ? 0.25 : words >= 8 ? 0.8 : 0.58;
  const overall = Number(((task + clarity) / 2).toFixed(3));

  return {
    overallScore: overall,
    dimensionScores: {
      "task-achievement": task,
      clarity,
      grammar: clarity,
      vocabulary: task,
    },
    dimensionConfidence: {
      "task-achievement": 0.72,
      clarity: 0.7,
      grammar: 0.64,
      vocabulary: 0.64,
    },
    supportingEvidence: [
      words < 3 ? "The response is too short to assess the task." : "The mock evaluator scored task coverage and clarity.",
    ],
    detectedErrors: mentionsProblem && mentionsNextStep ? [] : ["The response does not clearly name both the problem and a next step."],
    suggestedCorrections:
      mentionsProblem && mentionsNextStep
        ? []
        : ["Name what failed and state the next action in one or two sentences."],
    positiveObservations: mentionsProblem ? ["The response addresses the scenario."] : [],
    learnerFeedback:
      overall >= 0.7
        ? "This written response covers the task well enough for practice feedback."
        : "This response is usable, but it needs a clearer problem and next step.",
  };
}

function extractPromptField(prompt: string, label: string): string {
  const match = prompt.match(new RegExp(`^${label}:\\s*(.+)$`, "m"));
  return match?.[1]?.trim() ?? "";
}

function mockTeachingExplanation(prompt: string): Record<string, unknown> {
  const explanationLanguage = extractPromptField(prompt, "Explanation language") || "English";
  const mode = extractPromptField(prompt, "Teaching mode") || "SIMPLE";
  const objective = extractPromptField(prompt, "Objective") || "the current concept";
  const extraExamples = mode === "MORE_EXAMPLES" || mode === "DETAILED";

  return {
    title: `${objective} in ${explanationLanguage}`,
    simpleExplanation: `This concept decides how the idea in ${objective} should be expressed. Keep the form consistent with the prompt.`,
    detailedExplanation:
      mode === "DETAILED"
        ? `A detailed look at ${objective}: identify the required meaning, choose the matching form, and check that the answer stays consistent with the source. Write the explanation in ${explanationLanguage}.`
        : `Use ${objective} by matching the required meaning and keeping the form consistent.`,
    whyProblematic: "The submitted answer does not fully match the required meaning or form.",
    correctedVersion: "State the supported meaning in a complete, consistent form.",
    comparison: "The incorrect version misses the required meaning. The corrected version states it directly.",
    examples: extraExamples
      ? [
          "The migration ran longer than planned.",
          "We will retry after the database is stable.",
          "Yesterday the team sent the incident report.",
        ]
      : ["The migration ran longer than planned."],
    commonMistakes: ["Choosing a related detail that the prompt does not support."],
    whenUsed: "Use this concept when the prompt asks for the supported meaning or a matching form.",
    practice: {
      prompt: "Write the supported meaning in one short sentence.",
      expectedAnswer: "The migration ran longer than planned.",
      acceptedAnswers: [
        "The migration ran longer than planned.",
        "The migration took longer than planned.",
      ],
    },
  };
}

function mockShortAnswer(seed: string, difficulty: number): MockCardFixture {
  return {
    scenario: `A colleague asks for a concise update in scenario ${seed}.`,
    context: "Two-sentence written reply.",
    register: "neutral",
    instructions: "Answer in one or two sentences.",
    difficulty,
    explanation: "A complete answer names the problem and the next step.",
    tags: ["generated", "mock", `seed-${seed}`],
    content: {
      prompt: `In scenario ${seed}, explain what failed and what you will do next.`,
      minWords: 8,
      maxWords: 40,
    },
    expectedAnswer: {
      criteria: ["names the failure", "states a next step"],
      sampleAnswer: "The payment check failed, so I will rerun it and update the client.",
    },
    rubric: {
      dimensions: ["task-achievement", "clarity"],
      notes: "Score whether both required points appear.",
    },
  };
}
