import type { PrismaClient } from "@/generated/prisma/client";
import type { GenerationRequestInput } from "./schemas";

export type CompactGenerationContext = {
  targetLanguage: { id: string; code: string; name: string };
  originalLanguage: { id: string; code: string; name: string } | null;
  cardType: GenerationRequestInput["cardType"];
  difficulty: number;
  skill: { id: string; slug: string; name: string } | null;
  topic: { id: string; slug: string; name: string } | null;
  objective: { id: string; slug: string; title: string } | null;
  goal: { id: string; slug: string; name: string } | null;
  knownWeaknesses: Array<{ skillSlug: string; summary: string }>;
  recentScenarios: string[];
  diversitySeed: number;
};

export async function buildCompactGenerationContext(
  prisma: PrismaClient,
  userId: string,
  language: { id: string; code: string; name: string },
  input: GenerationRequestInput,
  diversitySeed: number,
): Promise<CompactGenerationContext> {
  const [profile, skill, topic, objective, goal, weaknesses, recentCards] = await Promise.all([
    prisma.learnerProfile.findUnique({
      where: { userId },
      include: { nativeLanguage: { select: { id: true, code: true, name: true } } },
    }),
    input.skillId
      ? prisma.skill.findUnique({
          where: { id: input.skillId },
          select: { id: true, slug: true, name: true },
        })
      : Promise.resolve(null),
    input.topicId
      ? prisma.topic.findUnique({
          where: { id: input.topicId },
          select: { id: true, slug: true, name: true },
        })
      : Promise.resolve(null),
    input.objectiveId
      ? prisma.learningObjective.findUnique({
          where: { id: input.objectiveId },
          select: { id: true, slug: true, title: true },
        })
      : Promise.resolve(null),
    input.goalId
      ? prisma.learningGoal.findUnique({
          where: { id: input.goalId },
          select: { id: true, slug: true, name: true },
        })
      : Promise.resolve(null),
    prisma.weaknessHypothesis.findMany({
      where: {
        userId,
        languageId: language.id,
        status: { in: ["SUSPECTED", "CONFIRMED", "IMPROVING"] },
      },
      orderBy: { lastObservedAt: "desc" },
      take: 5,
      include: { skill: { select: { slug: true } } },
    }),
    prisma.cardAttempt.findMany({
      where: { userId, languageId: language.id },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { card: { select: { scenario: true } } },
    }),
  ]);

  return {
    targetLanguage: language,
    originalLanguage: profile?.nativeLanguage ?? null,
    cardType: input.cardType,
    difficulty: input.difficulty,
    skill,
    topic,
    objective,
    goal,
    knownWeaknesses: weaknesses.map((row) => ({
      skillSlug: row.skill.slug,
      summary: row.summary,
    })),
    recentScenarios: recentCards
      .map((row) => row.card.scenario)
      .filter((scenario): scenario is string => Boolean(scenario)),
    diversitySeed,
  };
}

export function formatGenerationUserPrompt(context: CompactGenerationContext): string {
  return [
    `targetLanguage: ${context.targetLanguage.name} (${context.targetLanguage.code})`,
    `originalLanguage: ${context.originalLanguage?.name ?? "unspecified"}`,
    `cardType: ${context.cardType}`,
    `difficulty: ${context.difficulty}`,
    `skill: ${context.skill ? `${context.skill.name} (${context.skill.slug})` : "unspecified"}`,
    `topic: ${context.topic ? `${context.topic.name} (${context.topic.slug})` : "unspecified"}`,
    `objective: ${context.objective ? `${context.objective.title} (${context.objective.slug})` : "unspecified"}`,
    `goal: ${context.goal ? `${context.goal.name} (${context.goal.slug})` : "unspecified"}`,
    `knownWeaknesses: ${
      context.knownWeaknesses.length
        ? context.knownWeaknesses.map((item) => `${item.skillSlug}: ${item.summary}`).join("; ")
        : "none"
    }`,
    `recentScenarios: ${context.recentScenarios.length ? context.recentScenarios.join(" | ") : "none"}`,
    `diversitySeed: ${context.diversitySeed}`,
    "Create one original card. Do not copy recent scenarios.",
  ].join("\n");
}
