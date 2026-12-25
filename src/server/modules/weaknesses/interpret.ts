import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { generateStructuredOperation } from "@/server/ai/orchestration/structured";
import { getModelForOperation, AI_OPERATIONS } from "@/server/ai/models";
import { getWeaknessInterpretationPrompt } from "@/server/ai/prompts/weakness";
import { promptVersionLabel } from "@/server/ai/prompts/types";
import { getLLMProvider } from "@/server/ai/providers/registry";
import type { LLMProvider } from "@/server/ai/providers/types";
import { weaknessInterpretationSchema } from "@/server/ai/schemas/weakness";
import { getPrisma } from "@/server/db/client";
import { DomainError } from "@/server/modules/errors";
import { requireOwnedHypothesis } from "./service";

export async function interpretWeakness(
  userId: string,
  hypothesisId: string,
  deps: { prisma?: PrismaClient; provider?: LLMProvider } = {},
) {
  const prisma = deps.prisma ?? getPrisma();
  const provider = deps.provider ?? getLLMProvider();
  const hypothesis = await requireOwnedHypothesis(userId, hypothesisId, prisma);

  if (hypothesis.interpretation) {
    return {
      hypothesisId: hypothesis.id,
      status: hypothesis.status,
      confidence: hypothesis.confidence,
      interpretation: hypothesis.interpretation,
      mutatedState: false as const,
    };
  }

  const evidence = await prisma.weaknessHypothesisEvidence.findMany({
    where: { hypothesisId: hypothesis.id },
    take: 8,
    orderBy: { evidence: { createdAt: "desc" } },
    include: {
      evidence: {
        select: {
          polarity: true,
          modality: true,
          observedBehavior: true,
          hintUsed: true,
          score: true,
        },
      },
    },
  });

  const prompt = getWeaknessInterpretationPrompt();
  let generated;
  try {
    generated = await generateStructuredOperation({
      prisma,
      provider,
      userId,
      operation: AI_OPERATIONS.weaknessInterpretation,
      prompt,
      userPrompt: formatWeaknessInterpretationPrompt({
        skillName: hypothesis.skill.name,
        objectiveTitle: hypothesis.objective?.title ?? null,
        status: hypothesis.status,
        confidence: hypothesis.confidence,
        summary: hypothesis.summary,
        observations: evidence.map((link) => ({
          polarity: link.evidence.polarity,
          modality: link.evidence.modality,
          score: link.evidence.score,
          hintUsed: link.evidence.hintUsed,
          observedBehavior: link.evidence.observedBehavior,
        })),
      }),
      model: getModelForOperation(AI_OPERATIONS.weaknessInterpretation),
      schemaName: prompt.promptId,
      parse: (value) => weaknessInterpretationSchema.parse(value),
    });
  } catch {
    throw new DomainError(
      "PROVIDER_UNAVAILABLE",
      "Weakness interpretation is unavailable. The deterministic explanation is still available.",
    );
  }

  const interpretation = generated.data;
  await prisma.weaknessHypothesis.update({
    where: { id: hypothesis.id },
    data: {
      interpretation: interpretation as unknown as Prisma.InputJsonValue,
      interpretationModel: generated.model,
      interpretationPromptVersion: promptVersionLabel(prompt),
    },
  });

  const unchanged = await prisma.weaknessHypothesis.findUniqueOrThrow({
    where: { id: hypothesis.id },
    select: { status: true, confidence: true },
  });

  return {
    hypothesisId: hypothesis.id,
    status: unchanged.status,
    confidence: unchanged.confidence,
    interpretation,
    mutatedState: false as const,
  };
}

export function formatWeaknessInterpretationPrompt(input: {
  skillName: string;
  objectiveTitle: string | null;
  status: string;
  confidence: number;
  summary: string;
  observations: Array<{
    polarity: string;
    modality: string;
    score: number;
    hintUsed: boolean;
    observedBehavior: string;
  }>;
}): string {
  return [
    `Skill: ${input.skillName}`,
    input.objectiveTitle ? `Objective: ${input.objectiveTitle}` : "Objective: none",
    `Detector status: ${input.status}`,
    `Detector confidence: ${input.confidence}`,
    `Detector summary: ${input.summary}`,
    "Observations:",
    ...input.observations.map(
      (row, index) =>
        `${index + 1}. ${row.polarity} ${row.modality} score=${row.score} hint=${row.hintUsed} :: ${row.observedBehavior}`,
    ),
    "Interpret the detector result. Do not change status or confidence.",
  ].join("\n");
}
