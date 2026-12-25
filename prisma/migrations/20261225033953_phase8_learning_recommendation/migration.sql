-- CreateEnum
CREATE TYPE "RecommendationStatus" AS ENUM ('ACTIVE', 'CONSUMED', 'SUPERSEDED');

-- CreateEnum
CREATE TYPE "RecommendationSource" AS ENUM ('RANKED', 'MANUAL', 'FALLBACK');

-- CreateTable
CREATE TABLE "LearningRecommendation" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "languageId" TEXT NOT NULL,
    "cardId" TEXT,
    "skillId" TEXT,
    "topicId" TEXT,
    "objectiveId" TEXT,
    "status" "RecommendationStatus" NOT NULL DEFAULT 'ACTIVE',
    "source" "RecommendationSource" NOT NULL DEFAULT 'RANKED',
    "reasonCode" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "expectedBenefit" TEXT NOT NULL,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "needsGeneration" BOOLEAN NOT NULL DEFAULT false,
    "rankingVersion" TEXT NOT NULL,
    "rankingFactors" JSONB NOT NULL,
    "generationRequest" JSONB,
    "recommendedOn" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "consumedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LearningRecommendation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LearningRecommendation_userId_languageId_status_idx" ON "LearningRecommendation"("userId", "languageId", "status");

-- CreateIndex
CREATE INDEX "LearningRecommendation_userId_languageId_recommendedOn_stat_idx" ON "LearningRecommendation"("userId", "languageId", "recommendedOn", "status");

-- CreateIndex
CREATE INDEX "LearningRecommendation_cardId_idx" ON "LearningRecommendation"("cardId");

-- AddForeignKey
ALTER TABLE "LearningRecommendation" ADD CONSTRAINT "LearningRecommendation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LearningRecommendation" ADD CONSTRAINT "LearningRecommendation_languageId_fkey" FOREIGN KEY ("languageId") REFERENCES "Language"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LearningRecommendation" ADD CONSTRAINT "LearningRecommendation_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LearningRecommendation" ADD CONSTRAINT "LearningRecommendation_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LearningRecommendation" ADD CONSTRAINT "LearningRecommendation_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "Topic"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LearningRecommendation" ADD CONSTRAINT "LearningRecommendation_objectiveId_fkey" FOREIGN KEY ("objectiveId") REFERENCES "LearningObjective"("id") ON DELETE SET NULL ON UPDATE CASCADE;
