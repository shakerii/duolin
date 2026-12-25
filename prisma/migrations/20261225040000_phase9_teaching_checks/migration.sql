-- Range checks for teaching records
ALTER TABLE "TeachingExplanation" ADD CONSTRAINT "TeachingExplanation_version_positive" CHECK ("version" >= 1);
ALTER TABLE "TeachingPracticeCheck" ADD CONSTRAINT "TeachingPracticeCheck_score_range" CHECK ("score" IS NULL OR ("score" >= 0 AND "score" <= 1));
