import type { CardType } from "@/generated/prisma/client";

const OPTION_IDS = ["a", "b", "c", "d", "e", "f"];

export function coerceGeneratedCard(cardType: CardType, value: unknown): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return value;
  }

  const envelope = { ...(value as Record<string, unknown>) };
  const content =
    envelope.content && typeof envelope.content === "object" && !Array.isArray(envelope.content)
      ? { ...(envelope.content as Record<string, unknown>) }
      : {};

  if (typeof envelope.prompt === "string" && typeof content.prompt !== "string") {
    content.prompt = envelope.prompt;
  }

  if (cardType === "MULTIPLE_CHOICE") {
    content.options = coerceOptions(content.options ?? envelope.options);
    envelope.expectedAnswer = coerceMultipleChoiceAnswer(
      envelope.expectedAnswer,
      content.options,
    );
  }

  if (cardType === "FILL_IN_THE_BLANK") {
    content.blanks = coerceBlankList(content.blanks);
    envelope.expectedAnswer = coerceFillInTheBlankAnswer(envelope.expectedAnswer, content.blanks);
  }

  envelope.content = content;
  return envelope;
}

function coerceOptions(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((option, index) => {
      if (typeof option === "string") {
        return { id: OPTION_IDS[index] ?? String(index + 1), text: option };
      }
      if (option && typeof option === "object") {
        const row = option as Record<string, unknown>;
        return {
          id: typeof row.id === "string" && row.id.trim() ? row.id : (OPTION_IDS[index] ?? String(index + 1)),
          text: typeof row.text === "string" ? row.text : typeof row.label === "string" ? row.label : "",
        };
      }
      return option;
    });
  }

  if (value && typeof value === "object") {
    return Object.entries(value as Record<string, unknown>).map(([key, nested], index) => {
      if (typeof nested === "string") {
        return { id: key || OPTION_IDS[index] || String(index + 1), text: nested };
      }
      if (nested && typeof nested === "object") {
        const row = nested as Record<string, unknown>;
        return {
          id: typeof row.id === "string" && row.id.trim() ? row.id : key,
          text: typeof row.text === "string" ? row.text : typeof row.label === "string" ? row.label : "",
        };
      }
      return { id: key, text: String(nested ?? "") };
    });
  }

  return value;
}

function coerceMultipleChoiceAnswer(expectedAnswer: unknown, options: unknown): unknown {
  const optionRows = Array.isArray(options)
    ? options.filter((option): option is { id: string; text: string } => {
        return Boolean(option && typeof option === "object" && "id" in option && "text" in option);
      })
    : [];

  if (typeof expectedAnswer === "string") {
    return { correctOptionId: matchOptionId(expectedAnswer, optionRows) };
  }

  if (expectedAnswer && typeof expectedAnswer === "object") {
    const answer = expectedAnswer as Record<string, unknown>;
    const raw =
      (typeof answer.correctOptionId === "string" && answer.correctOptionId) ||
      (typeof answer.correctAnswer === "string" && answer.correctAnswer) ||
      (typeof answer.answer === "string" && answer.answer) ||
      null;
    if (raw) {
      return { ...answer, correctOptionId: matchOptionId(raw, optionRows) };
    }
  }

  return expectedAnswer;
}

function coerceBlankList(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((blank, index) => {
      if (typeof blank === "string") {
        return { id: blank };
      }
      if (blank && typeof blank === "object" && "id" in blank) {
        return blank;
      }
      return { id: `blank${index + 1}` };
    });
  }

  if (value && typeof value === "object") {
    return Object.keys(value as Record<string, unknown>).map((id) => ({ id }));
  }

  return value;
}

function coerceFillInTheBlankAnswer(expectedAnswer: unknown, blanks: unknown): unknown {
  if (!expectedAnswer || typeof expectedAnswer !== "object") {
    return expectedAnswer;
  }

  const answer = { ...(expectedAnswer as Record<string, unknown>) };
  const blankRows = Array.isArray(answer.blanks)
    ? answer.blanks
    : answer.blanks && typeof answer.blanks === "object"
      ? Object.entries(answer.blanks as Record<string, unknown>).map(([id, accepted]) => ({
          id,
          acceptedAnswers: Array.isArray(accepted)
            ? accepted
            : typeof accepted === "string"
              ? [accepted]
              : [],
        }))
      : blanks;

  if (!Array.isArray(blankRows)) {
    return answer;
  }

  answer.blanks = blankRows.map((blank, index) => {
    if (typeof blank === "string") {
      return { id: `blank${index + 1}`, acceptedAnswers: [blank] };
    }
    if (blank && typeof blank === "object") {
      const row = blank as Record<string, unknown>;
      const accepted = row.acceptedAnswers ?? row.answers ?? row.answer;
      return {
        id: typeof row.id === "string" ? row.id : `blank${index + 1}`,
        acceptedAnswers: Array.isArray(accepted)
          ? accepted
          : typeof accepted === "string"
            ? [accepted]
            : [],
      };
    }
    return blank;
  });

  return answer;
}

function matchOptionId(value: string, options: Array<{ id: string; text: string }>): string {
  const trimmed = value.trim();
  const byId = options.find((option) => option.id === trimmed);
  if (byId) {
    return byId.id;
  }
  const byText = options.find((option) => option.text.trim().toLowerCase() === trimmed.toLowerCase());
  return byText?.id ?? trimmed;
}
