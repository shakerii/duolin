import { z } from "zod";
import type { GoalCategory, Prisma, PrismaClient } from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/client";

const rubricSeedSchema = z.object({
  dimensions: z.array(z.string().min(1)).min(1),
  notes: z.string().min(1),
});

export const storedFrameworkRubricsSchema = z.object({
  MULTIPLE_CHOICE: rubricSeedSchema,
  FILL_IN_THE_BLANK: rubricSeedSchema,
  SHORT_ANSWER: rubricSeedSchema,
});

export const unofficialScoreMappingSchema = z.object({
  kind: z.enum(["ielts-band", "toefl-total", "pte-score", "cambridge-scale"]),
  min: z.number(),
  max: z.number(),
  step: z.number().positive(),
  unitLabel: z.string().min(1),
  disclaimer: z.string().min(1),
});

export const frameworkSectionSchema = z.object({
  slug: z.string(),
  name: z.string(),
  skillSlugs: z.array(z.string()),
  taskFormats: z.array(z.string()),
  timeLimitMinutes: z.number().nullable(),
  notes: z.string(),
});

export type StoredFrameworkRubrics = z.infer<typeof storedFrameworkRubricsSchema>;
export type UnofficialScoreMapping = z.infer<typeof unofficialScoreMappingSchema>;

export type ActiveGoalFramework = {
  configId: string;
  goalId: string;
  goalName: string;
  goalSlug: string;
  category: GoalCategory;
  priority: number;
  frameworkKey: string;
  version: number;
  slug: string;
  title: string;
  sourceNotes: string;
  skillSlugs: string[];
  objectiveSlugs: string[];
  activityTypes: string[];
  sections: z.infer<typeof frameworkSectionSchema>[];
  timeConstraints: {
    suggestedSessionMinutes: number;
    examTimingNotes: string | null;
  };
  rubrics: StoredFrameworkRubrics;
  unofficialScoreMapping: UnofficialScoreMapping | null;
  isCustom: boolean;
};

const timeConstraintsSchema = z.object({
  suggestedSessionMinutes: z.number(),
  examTimingNotes: z.string().nullable(),
});

export async function listActiveGoalFrameworks(
  userId: string,
  languageId: string,
  prisma: PrismaClient = getPrisma(),
): Promise<ActiveGoalFramework[]> {
  const rows = await prisma.userLearningGoal.findMany({
    where: { userId, languageId },
    orderBy: [{ priority: "desc" }, { createdAt: "asc" }],
    include: {
      goal: {
        include: {
          frameworkConfigs: {
            where: { status: "ACTIVE" },
            orderBy: { version: "desc" },
            take: 1,
          },
        },
      },
    },
  });

  return rows.flatMap((row) => {
    const config = row.goal.frameworkConfigs[0];
    if (!config) {
      return [];
    }
    const parsed = parseFrameworkConfig(config, {
      goalId: row.goal.id,
      goalName: row.goal.name,
      goalSlug: row.goal.slug,
      category: row.goal.category,
      priority: row.priority,
      isCustom: row.goal.isCustom,
    });
    return parsed ? [parsed] : [];
  });
}

export function parseFrameworkConfig(
  config: {
    id: string;
    frameworkKey: string;
    version: number;
    slug: string;
    title: string;
    sourceNotes: string;
    sections: Prisma.JsonValue;
    skillSlugs: Prisma.JsonValue;
    objectiveSlugs: Prisma.JsonValue;
    activityTypes: Prisma.JsonValue;
    timeConstraints: Prisma.JsonValue;
    rubrics: Prisma.JsonValue;
    unofficialScoreMapping: Prisma.JsonValue;
  },
  goal: {
    goalId: string;
    goalName: string;
    goalSlug: string;
    category: GoalCategory;
    priority: number;
    isCustom: boolean;
  },
): ActiveGoalFramework | null {
  const rubrics = storedFrameworkRubricsSchema.safeParse(config.rubrics);
  const sections = z.array(frameworkSectionSchema).safeParse(config.sections);
  const timeConstraints = timeConstraintsSchema.safeParse(config.timeConstraints);
  if (!rubrics.success || !sections.success || !timeConstraints.success) {
    return null;
  }

  const mapping = config.unofficialScoreMapping
    ? unofficialScoreMappingSchema.safeParse(config.unofficialScoreMapping)
    : null;

  return {
    configId: config.id,
    goalId: goal.goalId,
    goalName: goal.goalName,
    goalSlug: goal.goalSlug,
    category: goal.category,
    priority: goal.priority,
    frameworkKey: config.frameworkKey,
    version: config.version,
    slug: config.slug,
    title: config.title,
    sourceNotes: config.sourceNotes,
    skillSlugs: asStringList(config.skillSlugs),
    objectiveSlugs: asStringList(config.objectiveSlugs),
    activityTypes: asStringList(config.activityTypes),
    sections: sections.data,
    timeConstraints: timeConstraints.data,
    rubrics: rubrics.data,
    unofficialScoreMapping: mapping?.success ? mapping.data : null,
    isCustom: goal.isCustom,
  };
}

export function defaultCustomRubrics(dimensions?: string[], notes?: string): StoredFrameworkRubrics {
  const shortDimensions =
    dimensions && dimensions.length > 0 ? dimensions : ["task-achievement", "clarity"];
  return {
    MULTIPLE_CHOICE: {
      dimensions: ["recognition", "accuracy"],
      notes: "Score recognition and accuracy. Do not score production or pronunciation.",
    },
    FILL_IN_THE_BLANK: {
      dimensions: ["accuracy", "form-control"],
      notes: "Score whether each blank matches an accepted form.",
    },
    SHORT_ANSWER: {
      dimensions: shortDimensions,
      notes: notes?.trim() || "Score whether the written response meets the custom goal.",
    },
  };
}

function asStringList(value: Prisma.JsonValue): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}
