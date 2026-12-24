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
