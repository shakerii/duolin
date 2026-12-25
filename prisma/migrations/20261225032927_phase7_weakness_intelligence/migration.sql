-- AlterTable
ALTER TABLE "SkillEvidence" ADD COLUMN     "assistanceLevel" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "difficulty" DOUBLE PRECISION NOT NULL DEFAULT 5,
ADD COLUMN     "score" DOUBLE PRECISION NOT NULL DEFAULT 0.5;

-- AlterTable
ALTER TABLE "WeaknessHypothesis" ADD COLUMN     "detectorVersion" TEXT NOT NULL DEFAULT 'weakness-detect.v1',
ADD COLUMN     "interpretation" JSONB,
ADD COLUMN     "interpretationModel" TEXT,
ADD COLUMN     "interpretationPromptVersion" TEXT;

-- Backfill evidence fields from the source attempt and card when they exist.
UPDATE "SkillEvidence" AS evidence
SET
  "score" = COALESCE(attempt."attemptScore", evidence."score"),
  "assistanceLevel" = GREATEST(attempt."assistanceLevel", CASE WHEN evidence."hintUsed" THEN 1 ELSE 0 END),
  "difficulty" = card."difficulty"
FROM "CardAttempt" AS attempt
JOIN "Card" AS card ON card."id" = attempt."cardId"
WHERE evidence."attemptId" = attempt."id";

ALTER TABLE "SkillEvidence" ADD CONSTRAINT "SkillEvidence_score_range" CHECK ("score" >= 0 AND "score" <= 1);
ALTER TABLE "SkillEvidence" ADD CONSTRAINT "SkillEvidence_difficulty_range" CHECK ("difficulty" >= 0 AND "difficulty" <= 10);
ALTER TABLE "SkillEvidence" ADD CONSTRAINT "SkillEvidence_assistance_nonnegative" CHECK ("assistanceLevel" >= 0);
