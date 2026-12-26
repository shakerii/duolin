import { GOAL_FRAMEWORK_CATALOG } from "./goal-frameworks";
import { GOAL_CATALOG } from "./goals";
import { LANGUAGE_CATALOG } from "./languages";
import { OBJECTIVE_CATALOG, SKILL_CATALOG } from "./skills";
import { TOPIC_CATALOG } from "./topics";

export type CatalogIssue = {
  catalog: "languages" | "skills" | "objectives" | "goals" | "topics" | "frameworks";
  message: string;
};

function uniqueValues(values: readonly string[]): string[] {
  const seen = new Set<string>();
  const duplicates: string[] = [];
  for (const value of values) {
    if (seen.has(value)) {
      duplicates.push(value);
    }
    seen.add(value);
  }
  return duplicates;
}

export function validateReferenceCatalogs(): CatalogIssue[] {
  const issues: CatalogIssue[] = [];

  for (const code of uniqueValues(LANGUAGE_CATALOG.map((item) => item.code))) {
    issues.push({ catalog: "languages", message: `Duplicate language code: ${code}` });
  }

  const skillSlugs = new Set(SKILL_CATALOG.map((item) => item.slug));
  for (const slug of uniqueValues(SKILL_CATALOG.map((item) => item.slug))) {
    issues.push({ catalog: "skills", message: `Duplicate skill slug: ${slug}` });
  }

  for (const skill of SKILL_CATALOG) {
    if (skill.parentSlug && !skillSlugs.has(skill.parentSlug)) {
      issues.push({
        catalog: "skills",
        message: `Skill ${skill.slug} references missing parent ${skill.parentSlug}`,
      });
    }
    if (skill.parentSlug === skill.slug) {
      issues.push({ catalog: "skills", message: `Skill ${skill.slug} cannot be its own parent` });
    }
  }

  const languageCodes = new Set(["*", ...LANGUAGE_CATALOG.map((item) => item.code)]);
  const objectiveKeys = OBJECTIVE_CATALOG.map(
    (item) => `${item.skillSlug}:${item.slug}:${item.languageCode}`,
  );
  for (const key of uniqueValues(objectiveKeys)) {
    issues.push({ catalog: "objectives", message: `Duplicate objective key: ${key}` });
  }

  for (const objective of OBJECTIVE_CATALOG) {
    if (!skillSlugs.has(objective.skillSlug)) {
      issues.push({
        catalog: "objectives",
        message: `Objective ${objective.slug} references missing skill ${objective.skillSlug}`,
      });
    }
    if (!languageCodes.has(objective.languageCode)) {
      issues.push({
        catalog: "objectives",
        message: `Objective ${objective.slug} uses unknown languageCode ${objective.languageCode}`,
      });
    }
    if (objective.parentSlug) {
      const parent = OBJECTIVE_CATALOG.find(
        (item) =>
          item.skillSlug === objective.skillSlug &&
          item.slug === objective.parentSlug &&
          item.languageCode === objective.languageCode,
      );
      if (!parent) {
        issues.push({
          catalog: "objectives",
          message: `Objective ${objective.slug} references missing parent ${objective.parentSlug}`,
        });
      }
    }
  }

  for (const slug of uniqueValues(GOAL_CATALOG.map((item) => item.slug))) {
    issues.push({ catalog: "goals", message: `Duplicate goal slug: ${slug}` });
  }

  for (const goal of GOAL_CATALOG) {
    for (const skillSlug of goal.skillSlugs) {
      if (!skillSlugs.has(skillSlug)) {
        issues.push({
          catalog: "goals",
          message: `Goal ${goal.slug} references missing skill ${skillSlug}`,
        });
      }
    }
  }

  for (const slug of uniqueValues(TOPIC_CATALOG.map((item) => item.slug))) {
    issues.push({ catalog: "topics", message: `Duplicate topic slug: ${slug}` });
  }

  const goalSlugs = new Set(GOAL_CATALOG.map((item) => item.slug));
  const objectiveSlugs = new Set(OBJECTIVE_CATALOG.map((item) => item.slug));

  for (const slug of uniqueValues(GOAL_FRAMEWORK_CATALOG.map((item) => item.slug))) {
    issues.push({ catalog: "frameworks", message: `Duplicate framework slug: ${slug}` });
  }

  for (const goal of GOAL_CATALOG) {
    if (!GOAL_FRAMEWORK_CATALOG.some((framework) => framework.goalSlug === goal.slug)) {
      issues.push({
        catalog: "frameworks",
        message: `Goal ${goal.slug} is missing a versioned framework`,
      });
    }
  }

  for (const framework of GOAL_FRAMEWORK_CATALOG) {
    if (!goalSlugs.has(framework.goalSlug)) {
      issues.push({
        catalog: "frameworks",
        message: `Framework ${framework.slug} references missing goal ${framework.goalSlug}`,
      });
    }
    if (framework.version < 1) {
      issues.push({
        catalog: "frameworks",
        message: `Framework ${framework.slug} must use a positive version`,
      });
    }
    for (const skillSlug of framework.skillSlugs) {
      if (!skillSlugs.has(skillSlug)) {
        issues.push({
          catalog: "frameworks",
          message: `Framework ${framework.slug} references missing skill ${skillSlug}`,
        });
      }
    }
    for (const section of framework.sections) {
      for (const skillSlug of section.skillSlugs) {
        if (!skillSlugs.has(skillSlug)) {
          issues.push({
            catalog: "frameworks",
            message: `Framework ${framework.slug} section ${section.slug} references missing skill ${skillSlug}`,
          });
        }
      }
    }
    for (const objectiveSlug of framework.objectiveSlugs) {
      if (!objectiveSlugs.has(objectiveSlug)) {
        issues.push({
          catalog: "frameworks",
          message: `Framework ${framework.slug} references missing objective ${objectiveSlug}`,
        });
      }
    }
  }

  const examKinds = GOAL_FRAMEWORK_CATALOG.filter((item) => item.unofficialScoreMapping).map(
    (item) => `${item.frameworkKey}:${item.unofficialScoreMapping?.kind}:${item.unofficialScoreMapping?.max}`,
  );
  const ielts = GOAL_FRAMEWORK_CATALOG.find((item) => item.frameworkKey === "ielts-academic");
  const toefl = GOAL_FRAMEWORK_CATALOG.find((item) => item.frameworkKey === "toefl-ibt");
  const pte = GOAL_FRAMEWORK_CATALOG.find((item) => item.frameworkKey === "pte-academic");
  if (
    ielts?.unofficialScoreMapping?.kind === toefl?.unofficialScoreMapping?.kind ||
    ielts?.unofficialScoreMapping?.kind === pte?.unofficialScoreMapping?.kind ||
    toefl?.unofficialScoreMapping?.kind === pte?.unofficialScoreMapping?.kind
  ) {
    issues.push({
      catalog: "frameworks",
      message: "IELTS, TOEFL, and PTE must not share a scoring assumption",
    });
  }
  if (new Set(examKinds).size !== examKinds.length) {
    issues.push({
      catalog: "frameworks",
      message: "Exam unofficial score mappings must stay distinct",
    });
  }

  return issues;
}
