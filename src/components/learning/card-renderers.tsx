"use client";

import type { ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export type PracticeAnswerDraft =
  | { optionId: string }
  | { blanks: { id: string; value: string }[] }
  | { text: string };

export type PracticeCardView = {
  cardType: string;
  instructions: string;
  content: {
    prompt: string;
    passage?: string;
    options?: { id: string; text: string }[];
    textWithBlanks?: string;
    blanks?: { id: string }[];
    minWords?: number;
    maxWords?: number;
  };
};

type RendererProps = {
  card: PracticeCardView;
  answer: PracticeAnswerDraft;
  disabled: boolean;
  onChange: (answer: PracticeAnswerDraft) => void;
};

type CardRenderer = (props: RendererProps) => ReactNode;

function MultipleChoiceRenderer({ card, answer, disabled, onChange }: RendererProps) {
  const optionId = "optionId" in answer ? answer.optionId : "";
  return (
    <div className="space-y-3">
      {card.content.passage ? (
        <blockquote className="rounded-md border border-border bg-muted px-3 py-2 text-sm">
          {card.content.passage}
        </blockquote>
      ) : null}
      <p className="font-medium">{card.content.prompt}</p>
      <fieldset className="space-y-2" disabled={disabled}>
        <legend className="sr-only">Answer choices</legend>
        {(card.content.options ?? []).map((option) => (
          <label key={option.id} className="flex gap-3 rounded-md border border-border px-3 py-2 text-sm">
            <input
              type="radio"
              name="practice-option"
              checked={optionId === option.id}
              onChange={() => onChange({ optionId: option.id })}
            />
            {option.text}
          </label>
        ))}
      </fieldset>
    </div>
  );
}

function FillInTheBlankRenderer({ card, answer, disabled, onChange }: RendererProps) {
  const blanks = "blanks" in answer ? answer.blanks : (card.content.blanks ?? []).map((blank) => ({ id: blank.id, value: "" }));
  const values = new Map(blanks.map((blank) => [blank.id, blank.value]));
  const parts = (card.content.textWithBlanks ?? "").split(/(\{\{[^}]+\}\})/g);

  function updateBlank(id: string, value: string) {
    const next = (card.content.blanks ?? []).map((blank) => ({
      id: blank.id,
      value: blank.id === id ? value : (values.get(blank.id) ?? ""),
    }));
    onChange({ blanks: next });
  }

  return (
    <div className="space-y-3">
      <p className="font-medium">{card.content.prompt}</p>
      <p className="flex flex-wrap items-center gap-2 text-sm leading-7">
        {parts.map((part, index) => {
          const match = part.match(/^\{\{([^}]+)\}\}$/);
          if (!match) {
            return <span key={`${part}-${index}`}>{part}</span>;
          }
          const blankId = match[1] ?? "";
          return (
            <Input
              key={blankId}
              aria-label={`Blank ${blankId}`}
              className="inline-flex h-9 w-36"
              disabled={disabled}
              value={values.get(blankId) ?? ""}
              onChange={(event) => updateBlank(blankId, event.target.value)}
            />
          );
        })}
      </p>
    </div>
  );
}

function ShortAnswerRenderer({ card, answer, disabled, onChange }: RendererProps) {
  const text = "text" in answer ? answer.text : "";
  return (
    <div className="space-y-3">
      <p className="font-medium">{card.content.prompt}</p>
      {card.content.minWords ? (
        <p className="text-sm text-muted-foreground">Write at least {card.content.minWords} words.</p>
      ) : null}
      <Label htmlFor="practice-short-answer">Your answer</Label>
      <Textarea
        id="practice-short-answer"
        value={text}
        disabled={disabled}
        onChange={(event) => onChange({ text: event.target.value })}
      />
    </div>
  );
}

function UnsupportedRenderer({ card }: RendererProps) {
  return (
    <p className="text-sm text-amber-700 dark:text-amber-300">
      {card.cardType.replaceAll("_", " ").toLowerCase()} cards cannot be practiced yet.
    </p>
  );
}

const RENDERERS: Record<string, CardRenderer> = {
  MULTIPLE_CHOICE: MultipleChoiceRenderer,
  FILL_IN_THE_BLANK: FillInTheBlankRenderer,
  SHORT_ANSWER: ShortAnswerRenderer,
};

export function getCardRenderer(cardType: string): CardRenderer {
  return RENDERERS[cardType] ?? UnsupportedRenderer;
}

export function emptyAnswerForCard(card: PracticeCardView): PracticeAnswerDraft {
  if (card.cardType === "MULTIPLE_CHOICE") {
    return { optionId: "" };
  }
  if (card.cardType === "FILL_IN_THE_BLANK") {
    return { blanks: (card.content.blanks ?? []).map((blank) => ({ id: blank.id, value: "" })) };
  }
  return { text: "" };
}

export function isAnswerReady(card: PracticeCardView, answer: PracticeAnswerDraft): boolean {
  if (card.cardType === "MULTIPLE_CHOICE") {
    return "optionId" in answer && answer.optionId.length > 0;
  }
  if (card.cardType === "FILL_IN_THE_BLANK") {
    return "blanks" in answer && answer.blanks.every((blank) => blank.value.trim().length > 0);
  }
  return "text" in answer && answer.text.trim().length > 0;
}

export function PracticeCardRenderer(props: RendererProps) {
  return getCardRenderer(props.card.cardType)(props);
}
