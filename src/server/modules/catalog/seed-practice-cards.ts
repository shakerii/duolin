import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { parseCardPayload } from "@/server/modules/content/card-types";
import { contentHash } from "./content-hash";
import { PRACTICE_CARD_TAG, PRACTICE_ITEM_CATALOG } from "./practice-items";

export async function seedPracticeCards(prisma: PrismaClient): Promise<number> {
  const [languages, skills, topics, objectives] = await Promise.all([
    prisma.language.findMany({ select: { id: true, code: true } }),
    prisma.skill.findMany({ select: { id: true, slug: true } }),
    prisma.topic.findMany({ select: { id: true, slug: true } }),
    prisma.learningObjective.findMany({ select: { id: true, slug: true, languageCode: true } }),
  ]);

  const languageIdByCode = new Map(languages.map((language) => [language.code, language.id]));
  const skillIdBySlug = new Map(skills.map((skill) => [skill.slug, skill.id]));
  const topicIdBySlug = new Map(topics.map((topic) => [topic.slug, topic.id]));

  for (const item of PRACTICE_ITEM_CATALOG) {
    const languageId = languageIdByCode.get(item.languageCode);
    if (!languageId) {
      throw new Error(`Missing language ${item.languageCode} for practice item ${item.key}`);
    }

    parseCardPayload(item.cardType, item.content, item.expectedAnswer);

    const hash = contentHash({
      key: item.key,
      content: item.content,
      expectedAnswer: item.expectedAnswer,
    });

    const card = await prisma.card.upsert({
      where: {
        languageId_cardType_contentHash: {
          languageId,
          cardType: item.cardType,
          contentHash: hash,
        },
      },
      update: {
        difficulty: item.difficulty,
        status: "APPROVED",
        visibility: "SHARED",
        scenario: item.scenario,
        context: item.context,
        instructions: item.instructions,
        content: item.content as Prisma.InputJsonValue,
        expectedAnswer: item.expectedAnswer as Prisma.InputJsonValue,
        rubric: item.rubric as Prisma.InputJsonValue,
        explanation: item.explanation,
        tags: [PRACTICE_CARD_TAG, item.key],
        generationSource: "MANUAL",
      },
      create: {
        languageId,
        cardType: item.cardType,
        difficulty: item.difficulty,
        status: "APPROVED",
        visibility: "SHARED",
        scenario: item.scenario,
        context: item.context,
        instructions: item.instructions,
        content: item.content as Prisma.InputJsonValue,
        expectedAnswer: item.expectedAnswer as Prisma.InputJsonValue,
        rubric: item.rubric as Prisma.InputJsonValue,
        explanation: item.explanation,
        tags: [PRACTICE_CARD_TAG, item.key],
        contentHash: hash,
        generationSource: "MANUAL",
      },
    });

    for (const skillSlug of item.skillSlugs) {
      const skillId = skillIdBySlug.get(skillSlug);
      if (!skillId) {
        throw new Error(`Missing skill ${skillSlug} for practice item ${item.key}`);
      }

      await prisma.cardSkill.upsert({
        where: { cardId_skillId: { cardId: card.id, skillId } },
        update: { weight: 1 },
        create: { cardId: card.id, skillId, weight: 1 },
      });
    }

    const topicId = topicIdBySlug.get(item.topicSlug);
    if (!topicId) {
      throw new Error(`Missing topic ${item.topicSlug} for practice item ${item.key}`);
    }

    await prisma.cardTopic.upsert({
      where: { cardId_topicId: { cardId: card.id, topicId } },
      update: {},
      create: { cardId: card.id, topicId },
    });

    if (item.objectiveSlug) {
      const objective =
        objectives.find(
          (row) => row.slug === item.objectiveSlug && row.languageCode === item.languageCode,
        ) ??
        objectives.find((row) => row.slug === item.objectiveSlug && row.languageCode === "*");
      if (!objective) {
        throw new Error(`Missing objective ${item.objectiveSlug} for practice item ${item.key}`);
      }
      await prisma.cardObjective.upsert({
        where: { cardId_objectiveId: { cardId: card.id, objectiveId: objective.id } },
        update: {},
        create: { cardId: card.id, objectiveId: objective.id },
      });
    }
  }

  return prisma.card.count({
    where: { tags: { has: PRACTICE_CARD_TAG }, status: "APPROVED" },
  });
}
