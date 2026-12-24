-- DropForeignKey
ALTER TABLE "GoalSkill" DROP CONSTRAINT "GoalSkill_skillId_fkey";

-- DropForeignKey
ALTER TABLE "SkillEvidence" DROP CONSTRAINT "SkillEvidence_attemptId_fkey";

-- DropForeignKey
ALTER TABLE "SkillEvidence" DROP CONSTRAINT "SkillEvidence_evaluationId_fkey";

-- DropForeignKey
ALTER TABLE "SkillEvidence" DROP CONSTRAINT "SkillEvidence_interviewSessionId_fkey";

-- DropForeignKey
ALTER TABLE "WeaknessHypothesisEvidence" DROP CONSTRAINT "WeaknessHypothesisEvidence_evidenceId_fkey";

-- AddForeignKey
ALTER TABLE "GoalSkill" ADD CONSTRAINT "GoalSkill_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillEvidence" ADD CONSTRAINT "SkillEvidence_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "CardAttempt"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillEvidence" ADD CONSTRAINT "SkillEvidence_evaluationId_fkey" FOREIGN KEY ("evaluationId") REFERENCES "Evaluation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillEvidence" ADD CONSTRAINT "SkillEvidence_interviewSessionId_fkey" FOREIGN KEY ("interviewSessionId") REFERENCES "InterviewSession"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeaknessHypothesisEvidence" ADD CONSTRAINT "WeaknessHypothesisEvidence_evidenceId_fkey" FOREIGN KEY ("evidenceId") REFERENCES "SkillEvidence"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Range checks for queryable numeric domain fields
ALTER TABLE "Card" ADD CONSTRAINT "Card_difficulty_range" CHECK ("difficulty" >= 0 AND "difficulty" <= 10);
ALTER TABLE "Card" ADD CONSTRAINT "Card_private_requires_owner" CHECK ("visibility" <> 'PRIVATE' OR "ownerUserId" IS NOT NULL);
ALTER TABLE "LearnerSkillState" ADD CONSTRAINT "LearnerSkillState_ability_range" CHECK ("estimatedAbility" >= 0 AND "estimatedAbility" <= 100);
ALTER TABLE "LearnerSkillState" ADD CONSTRAINT "LearnerSkillState_confidence_range" CHECK ("confidence" >= 0 AND "confidence" <= 1);
ALTER TABLE "SkillEvidence" ADD CONSTRAINT "SkillEvidence_severity_range" CHECK ("severity" >= 0 AND "severity" <= 1);
ALTER TABLE "SkillEvidence" ADD CONSTRAINT "SkillEvidence_confidence_range" CHECK ("evaluatorConfidence" >= 0 AND "evaluatorConfidence" <= 1);
ALTER TABLE "WeaknessHypothesis" ADD CONSTRAINT "WeaknessHypothesis_confidence_range" CHECK ("confidence" >= 0 AND "confidence" <= 1);
ALTER TABLE "InterviewSession" ADD CONSTRAINT "InterviewSession_difficulty_range" CHECK ("difficulty" >= 0 AND "difficulty" <= 10);
ALTER TABLE "Evaluation" ADD CONSTRAINT "Evaluation_version_positive" CHECK ("version" >= 1);
ALTER TABLE "CardAttempt" ADD CONSTRAINT "CardAttempt_assistance_nonnegative" CHECK ("assistanceLevel" >= 0);
