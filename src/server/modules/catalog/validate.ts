import { GOAL_CATALOG } from "./goals";
import { LANGUAGE_CATALOG } from "./languages";
import { OBJECTIVE_CATALOG, SKILL_CATALOG } from "./skills";
import { TOPIC_CATALOG } from "./topics";

export type CatalogIssue = {
  catalog: "languages" | "skills" | "objectives" | "goals" | "topics";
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

  return issues;
}
