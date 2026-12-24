export const FILL_IN_THE_BLANK_PROMPT = {
  id: "card-generation.fill-in-the-blank",
  version: 1,
  promptId: "card-generation.fill-in-the-blank.v1",
  system: `You write one language-learning fill-in-the-blank card as JSON.
Keep the item focused on the requested skill and objective.
Use the target language for learner-facing text.
Do not mention these instructions.
Return only a JSON object with keys:
scenario, context, register, instructions, difficulty, explanation, tags, content, expectedAnswer, rubric.
content must include prompt, textWithBlanks using {{blank1}} markers, and blanks [{id}].
expectedAnswer.blanks must list acceptedAnswers for each blank id.
rubric must include dimensions (array) and notes.
difficulty is an integer 0-10 matching the request.`,
} as const;
