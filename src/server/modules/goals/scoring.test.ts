import { describe, expect, it } from "vitest";
import { GOAL_FRAMEWORK_CATALOG } from "@/server/modules/catalog/goal-frameworks";
import { mapAbilityToUnofficialEstimate } from "./scoring";

describe("unofficial exam score mapping", () => {
  it("does not share IELTS, TOEFL, and PTE scoring assumptions", () => {
    const ielts = mappingFor("ielts-academic");
    const toefl = mappingFor("toefl-ibt");
    const pte = mappingFor("pte-academic");

    const ieltsEstimate = mapAbilityToUnofficialEstimate(ielts, 70);
    const toeflEstimate = mapAbilityToUnofficialEstimate(toefl, 70);
    const pteEstimate = mapAbilityToUnofficialEstimate(pte, 70);

    expect(ieltsEstimate.kind).toBe("ielts-band");
    expect(toeflEstimate.kind).toBe("toefl-total");
    expect(pteEstimate.kind).toBe("pte-score");
    expect(ieltsEstimate.value).not.toBe(toeflEstimate.value);
    expect(toeflEstimate.value).not.toBe(pteEstimate.value);
    expect(ieltsEstimate.value).toBeGreaterThanOrEqual(0);
    expect(ieltsEstimate.value).toBeLessThanOrEqual(9);
    expect(toeflEstimate.value).toBeGreaterThanOrEqual(0);
    expect(toeflEstimate.value).toBeLessThanOrEqual(120);
    expect(pteEstimate.value).toBeGreaterThanOrEqual(10);
    expect(pteEstimate.value).toBeLessThanOrEqual(90);
    expect(ieltsEstimate.disclaimer.toLowerCase()).toContain("unofficial");
    expect(toeflEstimate.disclaimer.toLowerCase()).not.toContain("official toefl score of");
  });

  it("rounds IELTS practice estimates to half bands", () => {
    const estimate = mapAbilityToUnofficialEstimate(mappingFor("ielts-academic"), 67);
    expect(estimate.value * 2).toBe(Math.round(estimate.value * 2));
  });
});

function mappingFor(frameworkKey: string) {
  const mapping = GOAL_FRAMEWORK_CATALOG.find((item) => item.frameworkKey === frameworkKey)
    ?.unofficialScoreMapping;
  if (!mapping) {
    throw new Error(`Missing mapping for ${frameworkKey}`);
  }
  return mapping;
}
