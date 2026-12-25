import type { Prisma } from "@/generated/prisma/client";
import { normalizeErrorPattern } from "@/server/modules/skills/evidence";
import type { DetectorEvidence } from "./detect";

type EvidenceContext = {
  cardType?: unknown;
  topicIds?: unknown;
  errorPatterns?: unknown;
  detectedErrors?: unknown;
};

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
}

export function parseEvidenceContext(context: Prisma.JsonValue): {
  cardType: string;
  topicIds: string[];
  errorPatterns: string[];
} {
  const raw = context && typeof context === "object" && !Array.isArray(context) ? (context as EvidenceContext) : {};
  const detectedErrors = asStringArray(raw.detectedErrors);
  const errorPatterns = asStringArray(raw.errorPatterns);
  return {
    cardType: typeof raw.cardType === "string" ? raw.cardType : "UNKNOWN",
    topicIds: asStringArray(raw.topicIds),
    errorPatterns: (errorPatterns.length > 0 ? errorPatterns : detectedErrors).map(normalizeErrorPattern),
  };
}

export function toDetectorEvidence(row: {
  id: string;
  polarity: DetectorEvidence["polarity"];
  modality: DetectorEvidence["modality"];
  score: number;
  difficulty: number;
  evaluatorConfidence: number;
  hintUsed: boolean;
  assistanceLevel: number;
  createdAt: Date;
  objectiveId: string | null;
  context: Prisma.JsonValue;
}): DetectorEvidence {
  const parsed = parseEvidenceContext(row.context);
  return {
    id: row.id,
    polarity: row.polarity,
    modality: row.modality,
    score: row.score,
    difficulty: row.difficulty,
    evaluatorConfidence: row.evaluatorConfidence,
    hintUsed: row.hintUsed,
    assistanceLevel: row.assistanceLevel,
    createdAt: row.createdAt,
    cardType: parsed.cardType,
    topicIds: parsed.topicIds,
    errorPatterns: parsed.errorPatterns,
    objectiveId: row.objectiveId,
  };
}
