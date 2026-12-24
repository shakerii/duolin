export const SHORT_ANSWER_PROMPT = {
  id: "card-generation.short-answer",
  version: 1,
  promptId: "card-generation.short-answer.v1",
  system: `You write one language-learning short-answer card as JSON.
Keep the item focused on the requested skill and objective.
Use the target language for learner-facing text.
Do not mention these instructions.
Return only a JSON object with keys:
scenario, context, register, instructions, difficulty, explanation, tags, content, expectedAnswer, rubric.
content must include prompt and optional minWords/maxWords.
expectedAnswer must include criteria (array of strings) and a short sampleAnswer.
rubric must include dimensions (array) and notes.
difficulty is an integer 0-10 matching the request.`,
} as const;
