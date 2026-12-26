import { Prisma, type PrismaClient } from "@/generated/prisma/client";
import { GOAL_FRAMEWORK_CATALOG } from "./goal-frameworks";
import { GOAL_CATALOG } from "./goals";
import { LANGUAGE_CATALOG } from "./languages";
import { seedDiagnosticCards } from "./seed-diagnostic-cards";
import { seedPracticeCards } from "./seed-practice-cards";
import { OBJECTIVE_CATALOG, SKILL_CATALOG } from "./skills";
import { TOPIC_CATALOG } from "./topics";
import { validateReferenceCatalogs } from "./validate";

export type SeedCounts = {
  languages: number;
  skills: number;
  objectives: number;
  goals: number;
  topics: number;
  goalSkills: number;
  goalFrameworks: number;
  diagnosticCards: number;
  practiceCards: number;
};

export async function seedReferenceData(prisma: PrismaClient): Promise<SeedCounts> {
  const issues = validateReferenceCatalogs();
  if (issues.length > 0) {
    throw new Error(
      `Reference catalog is invalid:\n${issues.map((issue) => `- ${issue.message}`).join("\n")}`,
    );
  }

  for (const language of LANGUAGE_CATALOG) {
    await prisma.language.upsert({
      where: { code: language.code },
      update: {
        name: language.name,
        nativeName: language.nativeName,
        direction: language.direction,
        isActive: true,
      },
      create: language,
    });
  }

  const languages = await prisma.language.findMany({
    select: { id: true, code: true },
  });
  const languageIdByCode = new Map(languages.map((language) => [language.code, language.id]));

  for (const skill of SKILL_CATALOG) {
    await prisma.skill.upsert({
      where: { slug: skill.slug },
      update: {
        name: skill.name,
        description: skill.description,
        sortOrder: skill.sortOrder,
      },
      create: {
        slug: skill.slug,
        name: skill.name,
        description: skill.description,
        sortOrder: skill.sortOrder,
      },
    });
  }

  const skills = await prisma.skill.findMany({
    select: { id: true, slug: true },
  });
  const skillIdBySlug = new Map(skills.map((skill) => [skill.slug, skill.id]));

  for (const skill of SKILL_CATALOG) {
    const parentId = skill.parentSlug ? skillIdBySlug.get(skill.parentSlug) : null;
    if (skill.parentSlug && !parentId) {
      throw new Error(`Missing parent skill ${skill.parentSlug} for ${skill.slug}`);
    }

    await prisma.skill.update({
      where: { slug: skill.slug },
      data: { parentId: parentId ?? null },
    });
  }

  for (const objective of OBJECTIVE_CATALOG) {
    const skillId = skillIdBySlug.get(objective.skillSlug);
    if (!skillId) {
      throw new Error(`Missing skill ${objective.skillSlug} for objective ${objective.slug}`);
    }

    const languageId =
      objective.languageCode === "*" ? null : languageIdByCode.get(objective.languageCode);
    if (objective.languageCode !== "*" && !languageId) {
      throw new Error(
        `Missing language ${objective.languageCode} for objective ${objective.slug}`,
      );
    }

    await prisma.learningObjective.upsert({
      where: {
        skillId_slug_languageCode: {
          skillId,
          slug: objective.slug,
          languageCode: objective.languageCode,
        },
      },
      update: {
        title: objective.title,
        description: objective.description,
        sortOrder: objective.sortOrder,
        languageId: languageId ?? null,
      },
      create: {
        skillId,
        slug: objective.slug,
        title: objective.title,
        description: objective.description,
        sortOrder: objective.sortOrder,
        languageCode: objective.languageCode,
        languageId: languageId ?? null,
      },
    });
  }

  for (const goal of GOAL_CATALOG) {
    await prisma.learningGoal.upsert({
      where: { slug: goal.slug },
      update: {
        name: goal.name,
        description: goal.description,
        category: goal.category,
        assessmentFramework: goal.assessmentFramework,
        isCustom: false,
      },
      create: {
        slug: goal.slug,
        name: goal.name,
        description: goal.description,
        category: goal.category,
        assessmentFramework: goal.assessmentFramework,
        isCustom: false,
      },
    });
  }

  const goals = await prisma.learningGoal.findMany({
    where: { isCustom: false },
    select: { id: true, slug: true },
  });
  const goalIdBySlug = new Map(goals.map((goal) => [goal.slug, goal.id]));

  for (const goal of GOAL_CATALOG) {
    const goalId = goalIdBySlug.get(goal.slug);
    if (!goalId) {
      throw new Error(`Missing goal ${goal.slug} after upsert`);
    }

    for (const skillSlug of goal.skillSlugs) {
      const skillId = skillIdBySlug.get(skillSlug);
      if (!skillId) {
        throw new Error(`Missing skill ${skillSlug} for goal ${goal.slug}`);
      }

      await prisma.goalSkill.upsert({
        where: {
          goalId_skillId: { goalId, skillId },
        },
        update: { weight: 1 },
        create: { goalId, skillId, weight: 1 },
      });
    }
  }

  for (const framework of GOAL_FRAMEWORK_CATALOG) {
    const goalId = goalIdBySlug.get(framework.goalSlug);
    if (!goalId) {
      throw new Error(`Missing goal ${framework.goalSlug} for framework ${framework.slug}`);
    }

    await prisma.goalFrameworkConfig.upsert({
      where: { slug: framework.slug },
      update: {
        goalId,
        frameworkKey: framework.frameworkKey,
        version: framework.version,
        title: framework.title,
        sourceNotes: framework.sourceNotes,
        sections: framework.sections as unknown as Prisma.InputJsonValue,
        skillSlugs: [...framework.skillSlugs] as Prisma.InputJsonValue,
        objectiveSlugs: [...framework.objectiveSlugs] as Prisma.InputJsonValue,
        activityTypes: [...framework.activityTypes] as Prisma.InputJsonValue,
        timeConstraints: framework.timeConstraints as unknown as Prisma.InputJsonValue,
        rubrics: framework.rubrics as unknown as Prisma.InputJsonValue,
        unofficialScoreMapping: framework.unofficialScoreMapping
          ? (framework.unofficialScoreMapping as unknown as Prisma.InputJsonValue)
          : Prisma.JsonNull,
        status: "ACTIVE",
      },
      create: {
        goalId,
        frameworkKey: framework.frameworkKey,
        version: framework.version,
        slug: framework.slug,
        title: framework.title,
        sourceNotes: framework.sourceNotes,
        sections: framework.sections as unknown as Prisma.InputJsonValue,
        skillSlugs: [...framework.skillSlugs] as Prisma.InputJsonValue,
        objectiveSlugs: [...framework.objectiveSlugs] as Prisma.InputJsonValue,
        activityTypes: [...framework.activityTypes] as Prisma.InputJsonValue,
        timeConstraints: framework.timeConstraints as unknown as Prisma.InputJsonValue,
        rubrics: framework.rubrics as unknown as Prisma.InputJsonValue,
        unofficialScoreMapping: framework.unofficialScoreMapping
          ? (framework.unofficialScoreMapping as unknown as Prisma.InputJsonValue)
          : Prisma.JsonNull,
        status: "ACTIVE",
      },
    });
  }

  for (const topic of TOPIC_CATALOG) {
    await prisma.topic.upsert({
      where: { slug: topic.slug },
      update: {
        name: topic.name,
        description: topic.description,
        isCustom: false,
      },
      create: {
        slug: topic.slug,
        name: topic.name,
        description: topic.description,
        isCustom: false,
      },
    });
  }

  const diagnosticCards = await seedDiagnosticCards(prisma);
  const practiceCards = await seedPracticeCards(prisma);

  const [languageCount, skillCount, objectiveCount, goalCount, topicCount, goalSkillCount, frameworkCount] =
    await Promise.all([
      prisma.language.count(),
      prisma.skill.count(),
      prisma.learningObjective.count(),
      prisma.learningGoal.count({ where: { isCustom: false } }),
      prisma.topic.count({ where: { isCustom: false } }),
      prisma.goalSkill.count(),
      prisma.goalFrameworkConfig.count({ where: { goal: { isCustom: false } } }),
    ]);

  return {
    languages: languageCount,
    skills: skillCount,
    objectives: objectiveCount,
    goals: goalCount,
    topics: topicCount,
    goalSkills: goalSkillCount,
    goalFrameworks: frameworkCount,
    diagnosticCards,
    practiceCards,
  };
}
