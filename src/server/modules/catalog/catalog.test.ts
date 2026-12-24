import { describe, expect, it } from "vitest";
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
});
