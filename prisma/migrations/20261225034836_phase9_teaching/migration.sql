-- CreateEnum
CREATE TYPE "TeachingMode" AS ENUM ('SIMPLE', 'DETAILED', 'MORE_EXAMPLES', 'PRACTICE', 'PREFERRED_LANGUAGE', 'ORIGINAL_LANGUAGE');

-- CreateEnum
CREATE TYPE "TeachingStrategy" AS ENUM ('DIRECT_EXPLANATION', 'CONTRAST', 'WORKED_EXAMPLE', 'ERROR_REMEDIATION', 'REINFORCEMENT');

-- CreateEnum
CREATE TYPE "TeachingUnderstanding" AS ENUM ('UNCHECKED', 'UNDERSTOOD', 'NOT_UNDERSTOOD');

-- CreateTable
CREATE TABLE "TeachingSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "attemptId" TEXT NOT NULL,
    "evaluationId" TEXT NOT NULL,
    "languageId" TEXT NOT NULL,
    "skillId" TEXT,
    "objectiveId" TEXT,
    "explanationLanguageId" TEXT NOT NULL,
    "originalLanguageId" TEXT,
    "mode" "TeachingMode" NOT NULL DEFAULT 'SIMPLE',
    "strategy" "TeachingStrategy" NOT NULL,
    "mistakeType" TEXT NOT NULL,
    "requestContext" JSONB NOT NULL,
    "openedAt" TIMESTAMP(3),
    "understanding" "TeachingUnderstanding" NOT NULL DEFAULT 'UNCHECKED',
    "understoodAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TeachingSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeachingExplanation" (
    "id" TEXT NOT NULL,
    "teachingSessionId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "mode" "TeachingMode" NOT NULL,
    "explanationLanguageId" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "requestContext" JSONB NOT NULL,
    "promptVersion" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TeachingExplanation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeachingPracticeCheck" (
    "id" TEXT NOT NULL,
    "teachingSessionId" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,
    "expectedAnswer" TEXT NOT NULL,
    "acceptedAnswers" JSONB NOT NULL,
    "rawAnswer" TEXT,
    "score" DOUBLE PRECISION,
    "understood" BOOLEAN,
    "feedback" TEXT,
    "submittedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TeachingPracticeCheck_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TeachingSession_userId_languageId_createdAt_idx" ON "TeachingSession"("userId", "languageId", "createdAt");

-- CreateIndex
CREATE INDEX "TeachingSession_evaluationId_idx" ON "TeachingSession"("evaluationId");

-- CreateIndex
CREATE INDEX "TeachingSession_skillId_idx" ON "TeachingSession"("skillId");

-- CreateIndex
CREATE INDEX "TeachingSession_objectiveId_idx" ON "TeachingSession"("objectiveId");

-- CreateIndex
CREATE UNIQUE INDEX "TeachingSession_userId_attemptId_key" ON "TeachingSession"("userId", "attemptId");

-- CreateIndex
CREATE INDEX "TeachingExplanation_teachingSessionId_mode_explanationLangu_idx" ON "TeachingExplanation"("teachingSessionId", "mode", "explanationLanguageId");

-- CreateIndex
CREATE UNIQUE INDEX "TeachingExplanation_teachingSessionId_version_key" ON "TeachingExplanation"("teachingSessionId", "version");

-- CreateIndex
CREATE UNIQUE INDEX "TeachingPracticeCheck_teachingSessionId_key" ON "TeachingPracticeCheck"("teachingSessionId");

-- AddForeignKey
ALTER TABLE "TeachingSession" ADD CONSTRAINT "TeachingSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeachingSession" ADD CONSTRAINT "TeachingSession_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "CardAttempt"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeachingSession" ADD CONSTRAINT "TeachingSession_evaluationId_fkey" FOREIGN KEY ("evaluationId") REFERENCES "Evaluation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeachingSession" ADD CONSTRAINT "TeachingSession_languageId_fkey" FOREIGN KEY ("languageId") REFERENCES "Language"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeachingSession" ADD CONSTRAINT "TeachingSession_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeachingSession" ADD CONSTRAINT "TeachingSession_objectiveId_fkey" FOREIGN KEY ("objectiveId") REFERENCES "LearningObjective"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeachingSession" ADD CONSTRAINT "TeachingSession_explanationLanguageId_fkey" FOREIGN KEY ("explanationLanguageId") REFERENCES "Language"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeachingSession" ADD CONSTRAINT "TeachingSession_originalLanguageId_fkey" FOREIGN KEY ("originalLanguageId") REFERENCES "Language"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeachingExplanation" ADD CONSTRAINT "TeachingExplanation_teachingSessionId_fkey" FOREIGN KEY ("teachingSessionId") REFERENCES "TeachingSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeachingPracticeCheck" ADD CONSTRAINT "TeachingPracticeCheck_teachingSessionId_fkey" FOREIGN KEY ("teachingSessionId") REFERENCES "TeachingSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;
