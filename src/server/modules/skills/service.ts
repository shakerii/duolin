import type { EvidencePolarity, EvidenceModality, Prisma } from "@/generated/prisma/client";
import { cursorPageArgs, type CursorPageInput } from "@/server/db/pagination";
import { getPrisma } from "@/server/db/client";
import type { TransactionClient } from "@/server/db/transaction";
import { DomainError } from "@/server/modules/errors";
import { applyEvidenceToSkillState } from "./update-state";

export async function listSkillTaxonomy() {
  const skills = await getPrisma().skill.findMany({
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      slug: true,
      name: true,
      description: true,
      parentId: true,
      languageId: true,
      sortOrder: true,
    },
  });

  return skills;
}

export async function listLearningObjectives(input: { languageCode?: string; skillId?: string }) {
  const languageCode = input.languageCode ?? "*";
  return getPrisma().learningObjective.findMany({
    where: {
      ...(input.skillId ? { skillId: input.skillId } : {}),
      languageCode: languageCode === "*" ? "*" : { in: ["*", languageCode] },
    },
    orderBy: [{ skillId: "asc" }, { sortOrder: "asc" }],
    select: {
      id: true,
      skillId: true,
      slug: true,
      title: true,
      description: true,
      languageCode: true,
      parentId: true,
    },
  });
}

export async function listLearnerSkillStates(
  userId: string,
  input: CursorPageInput & { languageId: string },
) {
  const page = cursorPageArgs(input);
  const rows = await getPrisma().learnerSkillState.findMany({
    where: { userId, languageId: input.languageId },
    orderBy: [{ skill: { sortOrder: "asc" } }, { id: "asc" }],
    take: page.take + 1,
    ...(page.cursor ? { cursor: page.cursor, skip: page.skip } : {}),
    include: {
      skill: { select: { id: true, slug: true, name: true, parentId: true, sortOrder: true } },
    },
  });

  const hasMore = rows.length > page.take;
  const items = hasMore ? rows.slice(0, page.take) : rows;
  return {
    items: items.map((row) => ({
      id: row.id,
      skillId: row.skillId,
      skill: row.skill,
      estimatedAbility: row.estimatedAbility,
      confidence: row.confidence,
      evidenceCount: row.evidenceCount,
      status: row.status,
      trend: row.trend,
      lastAssessedAt: row.lastAssessedAt,
      lastPracticedAt: row.lastPracticedAt,
    })),
    nextCursor: hasMore ? items[items.length - 1]?.id ?? null : null,
  };
}

export async function ensureUnassessedSkillStates(
  tx: TransactionClient,
  input: { userId: string; languageId: string },
) {
  const skills = await tx.skill.findMany({
    where: { languageId: null },
    select: { id: true },
  });

  for (const skill of skills) {
    await tx.learnerSkillState.upsert({
      where: {
        userId_languageId_skillId: {
          userId: input.userId,
          languageId: input.languageId,
          skillId: skill.id,
        },
      },
      update: {},
      create: {
        userId: input.userId,
        languageId: input.languageId,
        skillId: skill.id,
      },
    });
  }
}

export async function recordEvidenceAndUpdateSkillState(
  tx: TransactionClient,
  input: {
    userId: string;
    languageId: string;
    skillId: string;
    objectiveId?: string | null;
    attemptId: string;
    evaluationId: string;
    evidenceType: string;
    observedBehavior: string;
    polarity: EvidencePolarity;
    modality: EvidenceModality;
    severity: number;
    evaluatorConfidence: number;
    hintUsed: boolean;
    assistanceLevel?: number;
    difficulty?: number;
    score: number;
    context: Prisma.InputJsonValue;
    evaluationVersion: string;
    assessedAt: Date;
    isDiagnostic: boolean;
    reason: string;
  },
) {
  const evidence = await tx.skillEvidence.create({
    data: {
      userId: input.userId,
      languageId: input.languageId,
      skillId: input.skillId,
      objectiveId: input.objectiveId ?? null,
      attemptId: input.attemptId,
      evaluationId: input.evaluationId,
      evidenceType: input.evidenceType,
      observedBehavior: input.observedBehavior,
      polarity: input.polarity,
      modality: input.modality,
      severity: input.severity,
      evaluatorConfidence: input.evaluatorConfidence,
      hintUsed: input.hintUsed,
      assistanceLevel: input.assistanceLevel ?? (input.hintUsed ? 1 : 0),
      score: input.score,
      difficulty: input.difficulty ?? 5,
      context: input.context,
      evaluationVersion: input.evaluationVersion,
    },
  });

  const current = await tx.learnerSkillState.findUnique({
    where: {
      userId_languageId_skillId: {
        userId: input.userId,
        languageId: input.languageId,
        skillId: input.skillId,
      },
    },
  });

  const next = applyEvidenceToSkillState(
    current
      ? {
          estimatedAbility: current.estimatedAbility,
          confidence: current.confidence,
          evidenceCount: current.evidenceCount,
        }
      : null,
    {
      score: input.score,
      evaluatorConfidence: input.evaluatorConfidence,
      hintUsed: input.hintUsed,
      polarity: input.polarity,
    },
  );

  const state = await tx.learnerSkillState.upsert({
    where: {
      userId_languageId_skillId: {
        userId: input.userId,
        languageId: input.languageId,
        skillId: input.skillId,
      },
    },
    update: {
      estimatedAbility: next.estimatedAbility,
      confidence: next.confidence,
      evidenceCount: next.evidenceCount,
      status: next.status,
      trend: next.trend,
      lastAssessedAt: input.isDiagnostic ? input.assessedAt : current?.lastAssessedAt,
      lastPracticedAt: input.isDiagnostic ? current?.lastPracticedAt : input.assessedAt,
    },
    create: {
      userId: input.userId,
      languageId: input.languageId,
      skillId: input.skillId,
      estimatedAbility: next.estimatedAbility,
      confidence: next.confidence,
      evidenceCount: next.evidenceCount,
      status: next.status,
      trend: next.trend,
      lastAssessedAt: input.isDiagnostic ? input.assessedAt : null,
      lastPracticedAt: input.isDiagnostic ? null : input.assessedAt,
    },
  });

  await tx.skillStateHistory.create({
    data: {
      learnerSkillStateId: state.id,
      userId: input.userId,
      previousAbility: current?.estimatedAbility ?? 0,
      newAbility: state.estimatedAbility,
      previousConfidence: current?.confidence ?? 0,
      newConfidence: state.confidence,
      previousStatus: current?.status ?? "UNASSESSED",
      newStatus: state.status,
      reason: input.reason,
      triggerEvidenceId: evidence.id,
    },
  });

  return { evidence, state };
}

export async function requireLanguage(languageId: string) {
  const language = await getPrisma().language.findFirst({
    where: { id: languageId, isActive: true },
    select: { id: true, code: true, name: true },
  });
  if (!language) {
    throw new DomainError("NOT_FOUND", "Language not found.");
  }
  return language;
}
