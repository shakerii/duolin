-- CreateEnum
CREATE TYPE "GoalFrameworkStatus" AS ENUM ('ACTIVE', 'SUPERSEDED');

-- AlterTable
ALTER TABLE "Evaluation" ADD COLUMN     "appliedGoalIds" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "goalFrameworkConfigId" TEXT;

-- CreateTable
CREATE TABLE "GoalFrameworkConfig" (
    "id" TEXT NOT NULL,
    "goalId" TEXT NOT NULL,
    "createdByUserId" TEXT,
    "frameworkKey" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "sourceNotes" TEXT NOT NULL,
    "sections" JSONB NOT NULL,
    "skillSlugs" JSONB NOT NULL,
    "objectiveSlugs" JSONB NOT NULL,
    "activityTypes" JSONB NOT NULL,
    "timeConstraints" JSONB NOT NULL,
    "rubrics" JSONB NOT NULL,
    "unofficialScoreMapping" JSONB,
    "status" "GoalFrameworkStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GoalFrameworkConfig_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GoalFrameworkConfig_slug_key" ON "GoalFrameworkConfig"("slug");

-- CreateIndex
CREATE INDEX "GoalFrameworkConfig_frameworkKey_status_idx" ON "GoalFrameworkConfig"("frameworkKey", "status");

-- CreateIndex
CREATE INDEX "GoalFrameworkConfig_createdByUserId_idx" ON "GoalFrameworkConfig"("createdByUserId");

-- CreateIndex
CREATE INDEX "GoalFrameworkConfig_goalId_status_idx" ON "GoalFrameworkConfig"("goalId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "GoalFrameworkConfig_goalId_version_key" ON "GoalFrameworkConfig"("goalId", "version");

-- CreateIndex
CREATE INDEX "Evaluation_goalFrameworkConfigId_idx" ON "Evaluation"("goalFrameworkConfigId");

-- AddForeignKey
ALTER TABLE "GoalFrameworkConfig" ADD CONSTRAINT "GoalFrameworkConfig_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "LearningGoal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoalFrameworkConfig" ADD CONSTRAINT "GoalFrameworkConfig_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Evaluation" ADD CONSTRAINT "Evaluation_goalFrameworkConfigId_fkey" FOREIGN KEY ("goalFrameworkConfigId") REFERENCES "GoalFrameworkConfig"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Range checks
ALTER TABLE "GoalFrameworkConfig" ADD CONSTRAINT "GoalFrameworkConfig_version_positive" CHECK ("version" >= 1);
