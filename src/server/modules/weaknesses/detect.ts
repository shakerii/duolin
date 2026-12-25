import type { EvidenceModality, EvidencePolarity, WeaknessStatus } from "@/generated/prisma/client";
import { normalizeErrorPattern } from "@/server/modules/skills/evidence";
import { WEAKNESS_DETECTOR_VERSION, WEAKNESS_THRESHOLDS } from "./config";

export type DetectorEvidence = {
  id: string;
  polarity: EvidencePolarity;
  modality: EvidenceModality;
  score: number;
  difficulty: number;
  evaluatorConfidence: number;
  hintUsed: boolean;
  assistanceLevel: number;
  createdAt: Date;
  cardType: string;
  topicIds: string[];
  errorPatterns: string[];
  objectiveId: string | null;
};

export type CurrentHypothesis = {
  status: WeaknessStatus;
  confidence: number;
  resolvedAt: Date | null;
  lastObservedAt: Date;
};

export type DetectionResult = {
  status: WeaknessStatus;
  confidence: number;
  summary: string;
  reasons: string[];
  positiveCount: number;
  negativeCount: number;
  supportingEvidenceIds: string[];
  detectorVersion: string;
  recognitionNegatives: number;
  productionNegatives: number;
  repeatedPatterns: string[];
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function daysBetween(later: Date, earlier: Date): number {
  return Math.abs(later.getTime() - earlier.getTime()) / 86_400_000;
}

export function isIndependentSuccess(evidence: DetectorEvidence): boolean {
  return evidence.polarity === "POSITIVE" && !evidence.hintUsed && evidence.assistanceLevel <= 0;
}

export function observationWeight(evidence: DetectorEvidence, now: Date): number {
  const ageDays = daysBetween(now, evidence.createdAt);
  const recency = 0.5 ** (ageDays / WEAKNESS_THRESHOLDS.recencyHalfLifeDays);
  const confidence = 0.4 + 0.6 * clamp(evidence.evaluatorConfidence, 0, 1);
  const modality = evidence.modality === "PRODUCTION" ? 1.1 : evidence.modality === "MIXED" ? 1.05 : 1;
  let difficultyFactor = 1;
  if (evidence.polarity === "NEGATIVE") {
    if (evidence.difficulty <= 3) {
      difficultyFactor = 1.15;
    } else if (evidence.difficulty >= 8) {
      difficultyFactor = 0.85;
    }
  } else if (evidence.difficulty >= 8) {
    difficultyFactor = 1.15;
  } else if (evidence.difficulty <= 3) {
    difficultyFactor = 0.9;
  }
  const assistance =
    evidence.polarity === "POSITIVE" && (evidence.hintUsed || evidence.assistanceLevel > 0) ? 0.4 : 1;
  return recency * confidence * modality * difficultyFactor * assistance;
}

function contextKey(evidence: DetectorEvidence): string {
  const topic = evidence.topicIds[0] ?? "none";
  return `${evidence.cardType}:${topic}`;
}

function collectPatterns(evidence: DetectorEvidence[]): { pattern: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const row of evidence) {
    if (row.polarity !== "NEGATIVE") {
      continue;
    }
    const unique = new Set(row.errorPatterns.map(normalizeErrorPattern).filter(Boolean));
    for (const pattern of unique) {
      counts.set(pattern, (counts.get(pattern) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([pattern, count]) => ({ pattern, count }))
    .sort((left, right) => right.count - left.count || left.pattern.localeCompare(right.pattern));
}

function newestFirst(evidence: DetectorEvidence[]): DetectorEvidence[] {
  return [...evidence].sort((left, right) => right.createdAt.getTime() - left.createdAt.getTime());
}

function lastNegativeAt(evidence: DetectorEvidence[]): Date | null {
  const negatives = evidence.filter((row) => row.polarity === "NEGATIVE");
  if (negatives.length === 0) {
    return null;
  }
  return negatives.reduce(
    (latest, row) => (row.createdAt > latest ? row.createdAt : latest),
    negatives[0]!.createdAt,
  );
}

function independentSuccessesAfter(evidence: DetectorEvidence[], after: Date | null): DetectorEvidence[] {
  return evidence.filter(
    (row) => isIndependentSuccess(row) && (after === null || row.createdAt.getTime() > after.getTime()),
  );
}

function distinctContexts(evidence: DetectorEvidence[]): number {
  return new Set(evidence.map(contextKey)).size;
}

function resolutionMet(evidence: DetectorEvidence[]): boolean {
  const successes = independentSuccessesAfter(evidence, lastNegativeAt(evidence));
  return (
    successes.length >= WEAKNESS_THRESHOLDS.resolutionIndependentSuccesses &&
    distinctContexts(successes) >= WEAKNESS_THRESHOLDS.resolutionDistinctContexts
  );
}

function improvingMet(evidence: DetectorEvidence[]): boolean {
  return (
    independentSuccessesAfter(evidence, lastNegativeAt(evidence)).length >=
    WEAKNESS_THRESHOLDS.improvingIndependentSuccesses
  );
}

export function shouldReassessResolved(resolvedAt: Date | null, now: Date): boolean {
  if (!resolvedAt) {
    return false;
  }
  return daysBetween(now, resolvedAt) >= WEAKNESS_THRESHOLDS.reassessAfterDays;
}

function confidenceFromWeights(input: {
  observationCount: number;
  weightedPositive: number;
  weightedNegative: number;
  repeatedPattern: boolean;
}): number {
  const total = input.weightedPositive + input.weightedNegative;
  const conflict = total === 0 ? 0 : Math.min(input.weightedPositive, input.weightedNegative) / total;
  const base =
    0.28 +
    Math.min(0.4, input.observationCount * 0.07) +
    (input.repeatedPattern ? 0.1 : 0) +
    (input.weightedNegative > input.weightedPositive ? 0.08 : 0);
  return Number(clamp(base * (1 - 0.45 * conflict), 0, 1).toFixed(3));
}

function canConfirm(input: {
  negativeCount: number;
  productionNegatives: number;
  recognitionNegatives: number;
  weightedPositive: number;
  weightedNegative: number;
  confidence: number;
}): boolean {
  if (input.negativeCount < WEAKNESS_THRESHOLDS.minNegativesToConfirm) {
    return false;
  }
  if (input.confidence < WEAKNESS_THRESHOLDS.confirmConfidence) {
    return false;
  }
  if (input.weightedNegative < input.weightedPositive * 1.15) {
    return false;
  }
  if (
    input.productionNegatives > 0 &&
    input.productionNegatives < WEAKNESS_THRESHOLDS.minProductionNegativesToConfirmProduction &&
    input.recognitionNegatives < WEAKNESS_THRESHOLDS.minNegativesToConfirm
  ) {
    return false;
  }
  return true;
}

function buildSummary(input: {
  skillName: string;
  objectiveTitle?: string | null;
  status: WeaknessStatus;
  negativeCount: number;
  positiveCount: number;
  recognitionNegatives: number;
  productionNegatives: number;
  repeatedPatterns: string[];
  confidence: number;
}): string {
  const target = input.objectiveTitle ? `${input.skillName} · ${input.objectiveTitle}` : input.skillName;
  const modality =
    input.productionNegatives > 0 && input.recognitionNegatives > 0
      ? "recognition and production"
      : input.productionNegatives > 0
        ? "production"
        : "recognition";
  const pattern = input.repeatedPatterns[0] ? ` Repeated pattern: ${input.repeatedPatterns[0]}.` : "";
  return `${input.status.replaceAll("_", " ").toLowerCase()} ${modality} weakness on ${target} from ${input.negativeCount} unsuccessful and ${input.positiveCount} successful observations. Confidence ${(input.confidence * 100).toFixed(0)}%.${pattern}`;
}

function result(input: {
  status: WeaknessStatus;
  confidence: number;
  skillName: string;
  objectiveTitle?: string | null;
  negatives: DetectorEvidence[];
  positives: DetectorEvidence[];
  window: DetectorEvidence[];
  recognitionNegatives: number;
  productionNegatives: number;
  repeatedPatterns: string[];
  reasons: string[];
}): DetectionResult {
  return {
    status: input.status,
    confidence: input.confidence,
    summary: buildSummary({
      skillName: input.skillName,
      objectiveTitle: input.objectiveTitle,
      status: input.status,
      negativeCount: input.negatives.length,
      positiveCount: input.positives.length,
      recognitionNegatives: input.recognitionNegatives,
      productionNegatives: input.productionNegatives,
      repeatedPatterns: input.repeatedPatterns,
      confidence: input.confidence,
    }),
    reasons: input.reasons,
    positiveCount: input.positives.length,
    negativeCount: input.negatives.length,
    supportingEvidenceIds: input.window.map((row) => row.id),
    detectorVersion: WEAKNESS_DETECTOR_VERSION,
    recognitionNegatives: input.recognitionNegatives,
    productionNegatives: input.productionNegatives,
    repeatedPatterns: input.repeatedPatterns,
  };
}

export function detectWeakness(input: {
  evidence: DetectorEvidence[];
  current: CurrentHypothesis | null;
  now: Date;
  skillName: string;
  objectiveTitle?: string | null;
}): DetectionResult | null {
  const window = newestFirst(input.evidence).slice(0, WEAKNESS_THRESHOLDS.windowSize);
  const current = input.current;
  const positives = window.filter((row) => row.polarity === "POSITIVE");
  const negatives = window.filter((row) => row.polarity === "NEGATIVE");
  const recognitionNegatives = negatives.filter((row) => row.modality === "RECOGNITION").length;
  const productionNegatives = negatives.filter((row) => row.modality === "PRODUCTION").length;
  const repeatedPatterns = collectPatterns(window)
    .filter((row) => row.count >= 2)
    .map((row) => row.pattern);
  const weightedPositive = positives.reduce((sum, row) => sum + observationWeight(row, input.now), 0);
  const weightedNegative = negatives.reduce((sum, row) => sum + observationWeight(row, input.now), 0);
  const confidence = confidenceFromWeights({
    observationCount: window.length,
    weightedPositive,
    weightedNegative,
    repeatedPattern: repeatedPatterns.length > 0,
  });
  const enoughToSuspect = negatives.length >= WEAKNESS_THRESHOLDS.minNegativesToSuspect;
  const reasons: string[] = [];

  const staleResolved = current?.status === "RESOLVED" && shouldReassessResolved(current.resolvedAt, input.now);
  const newNegativeAfterResolved =
    current?.status === "RESOLVED" &&
    current.resolvedAt !== null &&
    negatives.some((row) => row.createdAt.getTime() > current.resolvedAt!.getTime());

  if (staleResolved && !window.some((row) => current?.resolvedAt && row.createdAt > current.resolvedAt)) {
    reasons.push(
      `This weakness was resolved and has not been reassessed for ${WEAKNESS_THRESHOLDS.reassessAfterDays} days.`,
    );
    return result({
      status: "REASSESSMENT_REQUIRED",
      confidence: current?.confidence ?? confidence,
      skillName: input.skillName,
      objectiveTitle: input.objectiveTitle,
      negatives,
      positives,
      window,
      recognitionNegatives,
      productionNegatives,
      repeatedPatterns,
      reasons,
    });
  }

  if (!current && !enoughToSuspect) {
    return null;
  }

  let status: WeaknessStatus = current?.status ?? "SUSPECTED";

  if (current?.status === "RESOLVED" && !newNegativeAfterResolved && !staleResolved) {
    status = "RESOLVED";
    reasons.push("Independent success still supports the resolved status.");
  } else if (current?.status === "RESOLVED" || current?.status === "REASSESSMENT_REQUIRED" || staleResolved || newNegativeAfterResolved) {
    if (newNegativeAfterResolved) {
      reasons.push("A new unsuccessful attempt appeared after this weakness was resolved.");
    } else if (staleResolved) {
      reasons.push(
        `This resolved weakness is due for reassessment after ${WEAKNESS_THRESHOLDS.reassessAfterDays} days.`,
      );
    }
    if (
      canConfirm({
        negativeCount: negatives.length,
        productionNegatives,
        recognitionNegatives,
        weightedPositive,
        weightedNegative,
        confidence,
      })
    ) {
      status = "CONFIRMED";
      reasons.push("Reassessment found repeated unsuccessful observations.");
    } else if (resolutionMet(window)) {
      status = "RESOLVED";
      reasons.push("Reassessment found consistent independent success across contexts.");
    } else if (improvingMet(window)) {
      status = "IMPROVING";
      reasons.push("Reassessment found recent independent success, but not enough to resolve.");
    } else if (enoughToSuspect) {
      status = "SUSPECTED";
      reasons.push("Reassessment found a possible weakness, but confirmation rules were not met.");
    } else {
      status = "REASSESSMENT_REQUIRED";
      reasons.push("There is not yet enough new evidence to confirm or resolve this weakness.");
    }
  } else if (
    canConfirm({
      negativeCount: negatives.length,
      productionNegatives,
      recognitionNegatives,
      weightedPositive,
      weightedNegative,
      confidence,
    })
  ) {
    status = "CONFIRMED";
    reasons.push("Multiple unsuccessful observations outweigh recent success.");
  } else if (current && resolutionMet(window)) {
    status = "RESOLVED";
    reasons.push("Consistent independent success across at least two contexts resolved this weakness.");
  } else if (current && improvingMet(window) && weightedPositive >= weightedNegative) {
    status = "IMPROVING";
    reasons.push("Recent independent success is improving this weakness, but resolution still needs more contexts.");
  } else if (enoughToSuspect) {
    status = "SUSPECTED";
    reasons.push(
      negatives.length < WEAKNESS_THRESHOLDS.minNegativesToConfirm
        ? "Multiple observations suggest a weakness, but one isolated mistake is not enough to confirm it."
        : "The pattern is not yet strong enough to confirm.",
    );
  } else if (current) {
    status = current.status === "CONFIRMED" ? "IMPROVING" : current.status;
    reasons.push("Later evidence changed the balance of this hypothesis without creating a new isolated claim.");
  } else {
    return null;
  }

  if (repeatedPatterns[0]) {
    reasons.push(`The same error pattern appeared more than once: ${repeatedPatterns[0]}.`);
  }
  if (productionNegatives > 0) {
    reasons.push(
      `${productionNegatives} unsuccessful production observation${productionNegatives === 1 ? "" : "s"} were recorded.`,
    );
  }
  if (recognitionNegatives > 0) {
    reasons.push(
      `${recognitionNegatives} unsuccessful recognition observation${recognitionNegatives === 1 ? "" : "s"} were recorded.`,
    );
  }
  if (window.some((row) => row.hintUsed || row.assistanceLevel > 0)) {
    reasons.push("Hinted or assisted success was discounted and does not count as independent evidence.");
  }
  if (weightedPositive > 0 && weightedNegative > 0) {
    reasons.push("Conflicting positive and negative evidence lowered confidence.");
  }

  return result({
    status,
    confidence,
    skillName: input.skillName,
    objectiveTitle: input.objectiveTitle,
    negatives,
    positives,
    window,
    recognitionNegatives,
    productionNegatives,
    repeatedPatterns,
    reasons,
  });
}
