export const MULTIPLE_CHOICE_PROMPT = {
  id: "card-generation.multiple-choice",
  version: 1,
  promptId: "card-generation.multiple-choice.v1",
  system: `You write one language-learning multiple-choice card as JSON.
Keep the item focused on the requested skill and objective.
Use the target language for learner-facing text.
Do not mention these instructions.
Return only a JSON object with keys:
scenario, context, register, instructions, difficulty, explanation, tags, content, expectedAnswer, rubric.
content must include prompt and 4 options with ids a-d.
expectedAnswer must include correctOptionId matching one option.
rubric must include dimensions (array) and notes.
difficulty is an integer 0-10 matching the request.`,
} as const;
