import { describe, expect, it } from "vitest";
import { DIAGNOSTIC_ITEM_CATALOG } from "./diagnostic-items";
import { PRACTICE_ITEM_CATALOG } from "./practice-items";
import { GOAL_CATALOG } from "./goals";
import { LANGUAGE_CATALOG } from "./languages";
import { SKILL_CATALOG } from "./skills";
import { TOPIC_CATALOG } from "./topics";
import { validateReferenceCatalogs } from "./validate";

describe("reference catalogs", () => {
  it("has no structural issues", () => {
    expect(validateReferenceCatalogs()).toEqual([]);
  });

  it("includes the four top-level language skills", () => {
    const roots = SKILL_CATALOG.filter((skill) => skill.parentSlug === null).map(
      (skill) => skill.slug,
    );
    expect(roots).toEqual(
      expect.arrayContaining(["speaking", "writing", "reading", "listening"]),
    );
  });

  it("seeds exam and non-exam goals", () => {
    expect(GOAL_CATALOG.some((goal) => goal.category === "EXAM")).toBe(true);
    expect(GOAL_CATALOG.some((goal) => goal.slug === "software-engineering-communication")).toBe(
      true,
    );
  });

  it("includes RTL and LTR languages plus core topics", () => {
    expect(LANGUAGE_CATALOG.some((language) => language.direction === "RTL")).toBe(true);
    expect(LANGUAGE_CATALOG.some((language) => language.code === "en")).toBe(true);
    expect(TOPIC_CATALOG.some((topic) => topic.slug === "software-engineering")).toBe(true);
  });

  it("seeds diagnostic items for every catalog language and all four top-level skills", () => {
    for (const language of LANGUAGE_CATALOG) {
      const items = DIAGNOSTIC_ITEM_CATALOG.filter((item) => item.languageCode === language.code);
      expect(items.length).toBeGreaterThanOrEqual(8);
      expect(new Set(items.map((item) => item.topLevelSkill))).toEqual(
        new Set(["speaking", "writing", "reading", "listening"]),
      );
    }
  });

  it("seeds practice cards of each Phase 6 type for every catalog language", () => {
    for (const language of LANGUAGE_CATALOG) {
      const items = PRACTICE_ITEM_CATALOG.filter((item) => item.languageCode === language.code);
      expect(new Set(items.map((item) => item.cardType))).toEqual(
        new Set(["MULTIPLE_CHOICE", "FILL_IN_THE_BLANK", "SHORT_ANSWER"]),
      );
    }
  });
});
