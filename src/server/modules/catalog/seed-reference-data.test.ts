import "dotenv/config";

import { afterAll, describe, expect, it } from "vitest";
import { createPrismaClient } from "@/server/db/create-prisma-client";
import { GOAL_CATALOG } from "./goals";
import { LANGUAGE_CATALOG } from "./languages";
import { seedReferenceData } from "./seed-reference-data";
import { SKILL_CATALOG } from "./skills";
import { TOPIC_CATALOG } from "./topics";

const databaseUrl = process.env.DATABASE_URL;
const describeIfDb = databaseUrl ? describe : describe.skip;

describeIfDb("seedReferenceData", () => {
  const prisma = createPrismaClient(databaseUrl);

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("is idempotent and writes the catalog", async () => {
    const first = await seedReferenceData(prisma);
    const second = await seedReferenceData(prisma);

    expect(second).toEqual(first);
    expect(first.languages).toBeGreaterThanOrEqual(LANGUAGE_CATALOG.length);
    expect(first.skills).toBeGreaterThanOrEqual(SKILL_CATALOG.length);
    expect(first.goals).toBeGreaterThanOrEqual(GOAL_CATALOG.length);
    expect(first.topics).toBeGreaterThanOrEqual(TOPIC_CATALOG.length);

    const english = await prisma.language.findUnique({ where: { code: "en" } });
    const speaking = await prisma.skill.findUnique({ where: { slug: "speaking" } });
    const fluency = await prisma.skill.findUnique({
      where: { slug: "speaking.fluency" },
      include: { parent: true },
    });

    expect(english?.name).toBe("English");
    expect(speaking?.parentId).toBeNull();
    expect(fluency?.parent?.slug).toBe("speaking");
    expect(first.practiceCards).toBeGreaterThanOrEqual(42);
    expect(first.goalFrameworks).toBeGreaterThanOrEqual(GOAL_CATALOG.length);

    const ielts = await prisma.goalFrameworkConfig.findUnique({ where: { slug: "ielts-academic.v1" } });
    const toefl = await prisma.goalFrameworkConfig.findUnique({ where: { slug: "toefl-ibt.v1" } });
    expect(ielts?.status).toBe("ACTIVE");
    expect(toefl?.frameworkKey).toBe("toefl-ibt");
  }, 20000);
});
