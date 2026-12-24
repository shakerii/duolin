import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { DIAGNOSTIC_CARD_TAG } from "@/server/modules/assessments/diagnostic-item";
import { contentHash } from "./content-hash";
import { DIAGNOSTIC_ITEM_CATALOG } from "./diagnostic-items";

export async function seedDiagnosticCards(prisma: PrismaClient): Promise<number> {
  const [languages, skills, topics] = await Promise.all([
    prisma.language.findMany({ select: { id: true, code: true } }),
    prisma.skill.findMany({ select: { id: true, slug: true } }),
    prisma.topic.findMany({ select: { id: true, slug: true } }),
  ]);

  const languageIdByCode = new Map(languages.map((language) => [language.code, language.id]));
  const skillIdBySlug = new Map(skills.map((skill) => [skill.slug, skill.id]));
  const topicIdBySlug = new Map(topics.map((topic) => [topic.slug, topic.id]));

  for (const item of DIAGNOSTIC_ITEM_CATALOG) {
    const languageId = languageIdByCode.get(item.languageCode);
    if (!languageId) {
      throw new Error(`Missing language ${item.languageCode} for diagnostic item ${item.key}`);
    }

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
        tags: [DIAGNOSTIC_CARD_TAG, item.topLevelSkill, item.key],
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
        tags: [DIAGNOSTIC_CARD_TAG, item.topLevelSkill, item.key],
        contentHash: hash,
        generationSource: "MANUAL",
      },
    });

    for (const skillSlug of item.skillSlugs) {
      const skillId = skillIdBySlug.get(skillSlug);
      if (!skillId) {
        throw new Error(`Missing skill ${skillSlug} for diagnostic item ${item.key}`);
      }

      await prisma.cardSkill.upsert({
        where: { cardId_skillId: { cardId: card.id, skillId } },
        update: { weight: skillSlug === item.topLevelSkill ? 1 : 0.7 },
        create: {
          cardId: card.id,
          skillId,
          weight: skillSlug === item.topLevelSkill ? 1 : 0.7,
        },
      });
    }

    const topicId = topicIdBySlug.get(item.topicSlug);
    if (!topicId) {
      throw new Error(`Missing topic ${item.topicSlug} for diagnostic item ${item.key}`);
    }

    await prisma.cardTopic.upsert({
      where: { cardId_topicId: { cardId: card.id, topicId } },
      update: {},
      create: { cardId: card.id, topicId },
    });
  }

  return prisma.card.count({
    where: { tags: { has: DIAGNOSTIC_CARD_TAG }, status: "APPROVED" },
  });
}
