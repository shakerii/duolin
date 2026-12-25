import { Prisma, type PrismaClient, type WeaknessStatus } from "@/generated/prisma/client";
import { cursorPageArgs, type CursorPageInput } from "@/server/db/pagination";
import { getPrisma } from "@/server/db/client";
import type { TransactionClient } from "@/server/db/transaction";
import { withTransaction } from "@/server/db/transaction";
import { DomainError } from "@/server/modules/errors";
import { WEAKNESS_DETECTOR_VERSION, WEAKNESS_THRESHOLDS } from "./config";
import { toDetectorEvidence } from "./context";
import { detectWeakness, shouldReassessResolved, type CurrentHypothesis } from "./detect";

type WeaknessDb = PrismaClient | TransactionClient;

const evidenceSelect = {
  id: true,
  polarity: true,
  modality: true,
  score: true,
  difficulty: true,
  evaluatorConfidence: true,
  hintUsed: true,
  assistanceLevel: true,
  createdAt: true,
  objectiveId: true,
  context: true,
  observedBehavior: true,
  evidenceType: true,
  evaluationVersion: true,
  attemptId: true,
  skillId: true,
} satisfies Prisma.SkillEvidenceSelect;

export const WEAKNESS_EVIDENCE_TYPES = ["PRACTICE_ATTEMPT", "DIAGNOSTIC_ATTEMPT"] as const;

export async function detectWeaknessesAfterAttempt(
  tx: TransactionClient,
  input: {
    userId: string;
    languageId: string;
    skillIds: string[];
    now?: Date;
  },
) {
  const now = input.now ?? new Date();
  const skillIds = [...new Set(input.skillIds)];
  for (const skillId of skillIds) {
    await detectForSkill(tx, {
      userId: input.userId,
      languageId: input.languageId,
      skillId,
      now,
    });
  }
}

async function detectForSkill(
  tx: TransactionClient,
  input: { userId: string; languageId: string; skillId: string; now: Date },
) {
  const skill = await tx.skill.findUnique({
    where: { id: input.skillId },
    select: { id: true, name: true },
  });
  if (!skill) {
    return;
  }

  const rows = await tx.skillEvidence.findMany({
    where: {
      userId: input.userId,
      languageId: input.languageId,
      skillId: input.skillId,
      supersededById: null,
      evidenceType: { in: [...WEAKNESS_EVIDENCE_TYPES] },
    },
    orderBy: { createdAt: "desc" },
    take: WEAKNESS_THRESHOLDS.windowSize,
    select: evidenceSelect,
  });

  await upsertDetectedHypothesis(tx, {
    userId: input.userId,
    languageId: input.languageId,
    skillId: input.skillId,
    skillName: skill.name,
    objectiveId: null,
    objectiveKey: "",
    objectiveTitle: null,
    evidence: rows,
    now: input.now,
  });

  const objectiveIds = [...new Set(rows.map((row) => row.objectiveId).filter((id): id is string => Boolean(id)))];
  for (const objectiveId of objectiveIds) {
    const objectiveRows = rows.filter((row) => row.objectiveId === objectiveId);
    if (objectiveRows.length < WEAKNESS_THRESHOLDS.minObservations) {
      continue;
    }
    const objective = await tx.learningObjective.findUnique({
      where: { id: objectiveId },
      select: { title: true },
    });
    await upsertDetectedHypothesis(tx, {
      userId: input.userId,
      languageId: input.languageId,
      skillId: input.skillId,
      skillName: skill.name,
      objectiveId,
      objectiveKey: objectiveId,
      objectiveTitle: objective?.title ?? null,
      evidence: objectiveRows,
      now: input.now,
    });
  }
}

async function upsertDetectedHypothesis(
  tx: TransactionClient,
  input: {
    userId: string;
    languageId: string;
    skillId: string;
    skillName: string;
    objectiveId: string | null;
    objectiveKey: string;
    objectiveTitle: string | null;
    evidence: Array<Prisma.SkillEvidenceGetPayload<{ select: typeof evidenceSelect }>>;
    now: Date;
  },
) {
  const existing = await tx.weaknessHypothesis.findUnique({
    where: {
      userId_languageId_skillId_objectiveKey: {
        userId: input.userId,
        languageId: input.languageId,
        skillId: input.skillId,
        objectiveKey: input.objectiveKey,
      },
    },
  });

  const current: CurrentHypothesis | null = existing
    ? {
        status: existing.status,
        confidence: existing.confidence,
        resolvedAt: existing.resolvedAt,
        lastObservedAt: existing.lastObservedAt,
      }
    : null;

  const detected = detectWeakness({
    evidence: input.evidence.map(toDetectorEvidence),
    current,
    now: input.now,
    skillName: input.skillName,
    objectiveTitle: input.objectiveTitle,
  });

  if (!detected) {
    return;
  }

  const lastObservedAt =
    input.evidence.reduce<Date | null>(
      (latest, row) => (!latest || row.createdAt > latest ? row.createdAt : latest),
      existing?.lastObservedAt ?? null,
    ) ?? input.now;

  const hypothesis = existing
    ? await tx.weaknessHypothesis.update({
        where: { id: existing.id },
        data: {
          status: detected.status,
          confidence: detected.confidence,
          summary: detected.summary,
          detectorVersion: detected.detectorVersion,
          positiveCount: detected.positiveCount,
          negativeCount: detected.negativeCount,
          lastObservedAt,
          resolvedAt: detected.status === "RESOLVED" ? existing.resolvedAt ?? input.now : null,
          interpretation:
            existing.status === detected.status
              ? existing.interpretation === null
                ? Prisma.DbNull
                : existing.interpretation
              : Prisma.DbNull,
          interpretationModel: existing.status === detected.status ? existing.interpretationModel : null,
          interpretationPromptVersion:
            existing.status === detected.status ? existing.interpretationPromptVersion : null,
        },
      })
    : await tx.weaknessHypothesis.create({
        data: {
          userId: input.userId,
          languageId: input.languageId,
          skillId: input.skillId,
          objectiveId: input.objectiveId,
          objectiveKey: input.objectiveKey,
          status: detected.status,
          confidence: detected.confidence,
          summary: detected.summary,
          detectorVersion: detected.detectorVersion,
          positiveCount: detected.positiveCount,
          negativeCount: detected.negativeCount,
          firstObservedAt: input.evidence.at(-1)?.createdAt ?? input.now,
          lastObservedAt,
          resolvedAt: detected.status === "RESOLVED" ? input.now : null,
        },
      });

  if (!existing || existing.status !== detected.status) {
    await tx.weaknessHypothesisTransition.create({
      data: {
        hypothesisId: hypothesis.id,
        fromStatus: existing?.status ?? null,
        toStatus: detected.status,
        reason: detected.reasons[0] ?? "Detector updated the hypothesis.",
      },
    });
  }

  if (detected.supportingEvidenceIds.length > 0) {
    await tx.weaknessHypothesisEvidence.createMany({
      data: detected.supportingEvidenceIds.map((evidenceId) => ({
        hypothesisId: hypothesis.id,
        evidenceId,
      })),
      skipDuplicates: true,
    });
  }
}

export async function reassessResolvedWeaknesses(
  userId: string,
  languageId: string,
  now = new Date(),
  prisma: PrismaClient = getPrisma(),
) {
  const resolved = await prisma.weaknessHypothesis.findMany({
    where: { userId, languageId, status: "RESOLVED" },
    select: { id: true, skillId: true, resolvedAt: true },
  });
  const dueSkillIds = [
    ...new Set(
      resolved.filter((row) => shouldReassessResolved(row.resolvedAt, now)).map((row) => row.skillId),
    ),
  ];
  if (dueSkillIds.length === 0) {
    return;
  }

  await withTransaction(async (tx) => {
    await detectWeaknessesAfterAttempt(tx, {
      userId,
      languageId,
      skillIds: dueSkillIds,
      now,
    });
  }, prisma);
}

export async function ensureWeaknessDetectionForLanguage(
  userId: string,
  languageId: string,
  prisma: PrismaClient = getPrisma(),
) {
  const skills = await prisma.skillEvidence.findMany({
    where: { userId, languageId, supersededById: null, evidenceType: { in: [...WEAKNESS_EVIDENCE_TYPES] } },
    distinct: ["skillId"],
    select: { skillId: true },
  });
  if (skills.length === 0) {
    return;
  }

  await withTransaction(async (tx) => {
    await detectWeaknessesAfterAttempt(tx, {
      userId,
      languageId,
      skillIds: skills.map((row) => row.skillId),
    });
  }, prisma);
}

export async function listWeaknesses(
  userId: string,
  input: CursorPageInput & { languageId: string; status?: WeaknessStatus },
) {
  await ensureWeaknessDetectionForLanguage(userId, input.languageId);
  await reassessResolvedWeaknesses(userId, input.languageId);
  const page = cursorPageArgs(input);
  const rows = await getPrisma().weaknessHypothesis.findMany({
    where: {
      userId,
      languageId: input.languageId,
      ...(input.status ? { status: input.status } : { status: { not: "RESOLVED" } }),
    },
    orderBy: [{ confidence: "desc" }, { lastObservedAt: "desc" }, { id: "asc" }],
    take: page.take + 1,
    ...(page.cursor ? { cursor: page.cursor, skip: page.skip } : {}),
    include: {
      skill: { select: { id: true, slug: true, name: true } },
      objective: { select: { id: true, slug: true, title: true } },
    },
  });

  const hasMore = rows.length > page.take;
  const items = hasMore ? rows.slice(0, page.take) : rows;
  return {
    items: items.map((row) => ({
      id: row.id,
      status: row.status,
      confidence: row.confidence,
      summary: row.summary,
      positiveCount: row.positiveCount,
      negativeCount: row.negativeCount,
      firstObservedAt: row.firstObservedAt,
      lastObservedAt: row.lastObservedAt,
      resolvedAt: row.resolvedAt,
      detectorVersion: row.detectorVersion,
      skill: row.skill,
      objective: row.objective,
    })),
    nextCursor: hasMore ? items[items.length - 1]?.id ?? null : null,
  };
}

export async function getWeaknessExplanation(
  userId: string,
  input: { hypothesisId: string } & CursorPageInput,
) {
  const hypothesis = await getPrisma().weaknessHypothesis.findFirst({
    where: { id: input.hypothesisId, userId },
    include: {
      skill: { select: { id: true, slug: true, name: true } },
      objective: { select: { id: true, slug: true, title: true } },
      language: { select: { id: true, code: true, name: true } },
      transitions: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!hypothesis) {
    throw new DomainError("NOT_FOUND", "Weakness hypothesis not found.");
  }

  if (hypothesis.status === "RESOLVED") {
    await reassessResolvedWeaknesses(userId, hypothesis.languageId);
  }

  const refreshed = await getPrisma().weaknessHypothesis.findFirstOrThrow({
    where: { id: hypothesis.id, userId },
    include: {
      skill: { select: { id: true, slug: true, name: true } },
      objective: { select: { id: true, slug: true, title: true } },
      language: { select: { id: true, code: true, name: true } },
      transitions: { orderBy: { createdAt: "asc" } },
    },
  });

  const page = cursorPageArgs(input);
  const links = await getPrisma().weaknessHypothesisEvidence.findMany({
    where: { hypothesisId: refreshed.id },
    orderBy: [{ evidenceId: "desc" }],
    take: page.take + 1,
    ...(input.cursor
      ? { cursor: { hypothesisId_evidenceId: { hypothesisId: refreshed.id, evidenceId: input.cursor } }, skip: 1 }
      : {}),
    include: {
      evidence: {
        select: {
          ...evidenceSelect,
          attempt: {
            select: {
              id: true,
              kind: true,
              attemptScore: true,
              submittedAt: true,
              hintUsed: true,
              card: { select: { id: true, cardType: true, difficulty: true, instructions: true } },
            },
          },
        },
      },
    },
  });

  const hasMore = links.length > page.take;
  const pageLinks = hasMore ? links.slice(0, page.take) : links;
  const supporting = pageLinks.filter((link) => link.evidence.polarity === "NEGATIVE");
  const conflicting = pageLinks.filter((link) => link.evidence.polarity === "POSITIVE");

  const skillState = await getPrisma().learnerSkillState.findUnique({
    where: {
      userId_languageId_skillId: {
        userId,
        languageId: refreshed.languageId,
        skillId: refreshed.skillId,
      },
    },
    select: {
      estimatedAbility: true,
      confidence: true,
      evidenceCount: true,
      status: true,
      trend: true,
    },
  });

  return {
    id: refreshed.id,
    status: refreshed.status,
    confidence: refreshed.confidence,
    summary: refreshed.summary,
    detectorVersion: refreshed.detectorVersion,
    positiveCount: refreshed.positiveCount,
    negativeCount: refreshed.negativeCount,
    firstObservedAt: refreshed.firstObservedAt,
    lastObservedAt: refreshed.lastObservedAt,
    resolvedAt: refreshed.resolvedAt,
    skill: refreshed.skill,
    objective: refreshed.objective,
    language: refreshed.language,
    skillState,
    interpretation: refreshed.interpretation,
    interpretationModel: refreshed.interpretationModel,
    interpretationPromptVersion: refreshed.interpretationPromptVersion,
    why: buildWhy(refreshed),
    transitions: refreshed.transitions.map((row) => ({
      id: row.id,
      fromStatus: row.fromStatus,
      toStatus: row.toStatus,
      reason: row.reason,
      createdAt: row.createdAt,
    })),
    supportingAttempts: supporting.map(toAttemptExplanation),
    conflictingAttempts: conflicting.map(toAttemptExplanation),
    nextCursor: hasMore ? pageLinks[pageLinks.length - 1]?.evidenceId ?? null : null,
  };
}

function buildWhy(hypothesis: {
  status: WeaknessStatus;
  confidence: number;
  negativeCount: number;
  positiveCount: number;
  detectorVersion: string;
  summary: string;
}): string[] {
  return [
    hypothesis.summary,
    `Status ${hypothesis.status} with confidence ${(hypothesis.confidence * 100).toFixed(0)}%.`,
    `${hypothesis.negativeCount} unsuccessful and ${hypothesis.positiveCount} successful observations currently support this hypothesis.`,
    `Detector version ${hypothesis.detectorVersion}.`,
    "Skill estimates stay separate from this weakness claim.",
  ];
}

function toAttemptExplanation(link: {
  evidence: {
    id: string;
    polarity: string;
    modality: string;
    score: number;
    difficulty: number;
    evaluatorConfidence: number;
    hintUsed: boolean;
    assistanceLevel: number;
    observedBehavior: string;
    evidenceType: string;
    evaluationVersion: string;
    createdAt: Date;
    attempt: {
      id: string;
      kind: string;
      attemptScore: number | null;
      submittedAt: Date | null;
      hintUsed: boolean;
      card: { id: string; cardType: string; difficulty: number; instructions: string };
    } | null;
  };
}) {
  return {
    evidenceId: link.evidence.id,
    polarity: link.evidence.polarity,
    modality: link.evidence.modality,
    score: link.evidence.score,
    difficulty: link.evidence.difficulty,
    evaluatorConfidence: link.evidence.evaluatorConfidence,
    hintUsed: link.evidence.hintUsed,
    assistanceLevel: link.evidence.assistanceLevel,
    observedBehavior: link.evidence.observedBehavior,
    evidenceType: link.evidence.evidenceType,
    evaluationVersion: link.evidence.evaluationVersion,
    createdAt: link.evidence.createdAt,
    attempt: link.evidence.attempt,
  };
}

export async function requireOwnedHypothesis(userId: string, hypothesisId: string, db: WeaknessDb = getPrisma()) {
  const hypothesis = await db.weaknessHypothesis.findFirst({
    where: { id: hypothesisId, userId },
    include: {
      skill: { select: { name: true } },
      objective: { select: { title: true } },
    },
  });
  if (!hypothesis) {
    throw new DomainError("NOT_FOUND", "Weakness hypothesis not found.");
  }
  return hypothesis;
}

export { WEAKNESS_DETECTOR_VERSION };
