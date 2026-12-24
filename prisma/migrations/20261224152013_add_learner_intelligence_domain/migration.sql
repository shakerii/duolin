-- CreateEnum
CREATE TYPE "TextDirection" AS ENUM ('LTR', 'RTL');

-- CreateEnum
CREATE TYPE "GoalCategory" AS ENUM ('EXAM', 'GENERAL', 'PROFESSIONAL', 'ACADEMIC', 'CUSTOM');

-- CreateEnum
CREATE TYPE "CardType" AS ENUM ('MULTIPLE_CHOICE', 'FILL_IN_THE_BLANK', 'SHORT_ANSWER', 'SENTENCE_CORRECTION', 'SENTENCE_CONSTRUCTION', 'TRANSLATION', 'READING', 'LISTENING', 'WRITING', 'SPEAKING', 'PRONUNCIATION', 'VOCABULARY', 'SCENARIO_ROLEPLAY', 'CONVERSATION_COMPLETION', 'ERROR_IDENTIFICATION');

-- CreateEnum
CREATE TYPE "CardStatus" AS ENUM ('DRAFT', 'VALIDATING', 'APPROVED', 'REJECTED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "CardVisibility" AS ENUM ('SHARED', 'PRIVATE');

-- CreateEnum
CREATE TYPE "GenerationSource" AS ENUM ('MANUAL', 'GENERATED', 'IMPORTED');

-- CreateEnum
CREATE TYPE "AttemptKind" AS ENUM ('PRACTICE', 'DIAGNOSTIC', 'REVIEW', 'INTERVIEW');

-- CreateEnum
CREATE TYPE "AttemptStatus" AS ENUM ('STARTED', 'SUBMITTED', 'EVALUATED', 'ABANDONED');

-- CreateEnum
CREATE TYPE "EvaluatorKind" AS ENUM ('DETERMINISTIC', 'LLM', 'HYBRID');

-- CreateEnum
CREATE TYPE "EvidencePolarity" AS ENUM ('POSITIVE', 'NEGATIVE');

-- CreateEnum
CREATE TYPE "EvidenceModality" AS ENUM ('RECOGNITION', 'PRODUCTION', 'MIXED');

-- CreateEnum
CREATE TYPE "LearnerSkillStatus" AS ENUM ('UNASSESSED', 'LEARNING', 'DEVELOPING', 'STRONG');

-- CreateEnum
CREATE TYPE "SkillTrend" AS ENUM ('IMPROVING', 'STABLE', 'DECLINING', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "WeaknessStatus" AS ENUM ('SUSPECTED', 'CONFIRMED', 'IMPROVING', 'RESOLVED', 'REASSESSMENT_REQUIRED');

-- CreateEnum
CREATE TYPE "ReviewScheduleStatus" AS ENUM ('ACTIVE', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "RecallQuality" AS ENUM ('INCORRECT', 'PARTIAL', 'ASSISTED', 'INDEPENDENT', 'HIGH_CONFIDENCE');

-- CreateEnum
CREATE TYPE "NotificationChannel" AS ENUM ('IN_APP', 'EMAIL', 'WEB_PUSH');

-- CreateEnum
CREATE TYPE "NotificationKind" AS ENUM ('LEARNING_REVIEW', 'USER_REMINDER', 'GENERAL');

-- CreateEnum
CREATE TYPE "NotificationDeliveryStatus" AS ENUM ('PENDING', 'SCHEDULED', 'SENT', 'FAILED', 'CANCELLED', 'SKIPPED');

-- CreateEnum
CREATE TYPE "GenerationJobStatus" AS ENUM ('PENDING', 'RUNNING', 'SUCCEEDED', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "InterviewType" AS ENUM ('GENERAL_JOB', 'TECHNICAL', 'SOFTWARE_ENGINEERING', 'BEHAVIORAL', 'HR', 'MANAGEMENT', 'ACADEMIC', 'IELTS_SPEAKING', 'CUSTOM');

-- CreateEnum
CREATE TYPE "InterviewMode" AS ENUM ('TEXT', 'AUDIO');

-- CreateEnum
CREATE TYPE "InterviewStatus" AS ENUM ('CREATED', 'IN_PROGRESS', 'COMPLETED', 'ABANDONED');

-- CreateEnum
CREATE TYPE "InterviewMessageRole" AS ENUM ('INTERVIEWER', 'LEARNER', 'SYSTEM');

-- CreateEnum
CREATE TYPE "AudioPurpose" AS ENUM ('TTS_PROMPT', 'LEARNER_RECORDING', 'INTERVIEW', 'OTHER');

-- CreateEnum
CREATE TYPE "DiagnosticStatus" AS ENUM ('IN_PROGRESS', 'COMPLETED', 'ABANDONED');

-- CreateTable
CREATE TABLE "LearnerProfile" (
    "userId" TEXT NOT NULL,
    "nativeLanguageId" TEXT,
    "explanationLanguageId" TEXT,
    "interfaceLanguageId" TEXT,
    "preferredDialect" TEXT,
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "onboardingCompletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LearnerProfile_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "Language" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nativeName" TEXT NOT NULL,
    "direction" "TextDirection" NOT NULL DEFAULT 'LTR',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Language_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserLanguage" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "languageId" TEXT NOT NULL,
    "dialect" TEXT,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserLanguage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LearningGoal" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" "GoalCategory" NOT NULL,
    "assessmentFramework" TEXT,
    "isCustom" BOOLEAN NOT NULL DEFAULT false,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LearningGoal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserLearningGoal" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "goalId" TEXT NOT NULL,
    "languageId" TEXT NOT NULL,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "targetDate" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserLearningGoal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GoalSkill" (
    "goalId" TEXT NOT NULL,
    "skillId" TEXT NOT NULL,
    "weight" DOUBLE PRECISION NOT NULL DEFAULT 1,

    CONSTRAINT "GoalSkill_pkey" PRIMARY KEY ("goalId","skillId")
);

-- CreateTable
CREATE TABLE "Topic" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "isCustom" BOOLEAN NOT NULL DEFAULT false,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Topic_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserTopicPreference" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "topicId" TEXT NOT NULL,
    "languageId" TEXT NOT NULL,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserTopicPreference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Skill" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "parentId" TEXT,
    "languageId" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Skill_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LearningObjective" (
    "id" TEXT NOT NULL,
    "skillId" TEXT NOT NULL,
    "parentId" TEXT,
    "languageId" TEXT,
    "languageCode" TEXT NOT NULL DEFAULT '*',
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LearningObjective_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Card" (
    "id" TEXT NOT NULL,
    "languageId" TEXT NOT NULL,
    "cardType" "CardType" NOT NULL,
    "difficulty" INTEGER NOT NULL,
    "status" "CardStatus" NOT NULL DEFAULT 'DRAFT',
    "visibility" "CardVisibility" NOT NULL DEFAULT 'SHARED',
    "ownerUserId" TEXT,
    "scenario" TEXT,
    "context" TEXT,
    "register" TEXT,
    "instructions" TEXT NOT NULL,
    "content" JSONB NOT NULL,
    "expectedAnswer" JSONB,
    "rubric" JSONB,
    "explanation" TEXT,
    "tags" TEXT[],
    "contentVersion" INTEGER NOT NULL DEFAULT 1,
    "generationSource" "GenerationSource" NOT NULL DEFAULT 'MANUAL',
    "contentHash" TEXT NOT NULL,
    "embedding" vector,
    "embeddingModel" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Card_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CardSkill" (
    "cardId" TEXT NOT NULL,
    "skillId" TEXT NOT NULL,
    "weight" DOUBLE PRECISION NOT NULL DEFAULT 1,

    CONSTRAINT "CardSkill_pkey" PRIMARY KEY ("cardId","skillId")
);

-- CreateTable
CREATE TABLE "CardTopic" (
    "cardId" TEXT NOT NULL,
    "topicId" TEXT NOT NULL,

    CONSTRAINT "CardTopic_pkey" PRIMARY KEY ("cardId","topicId")
);

-- CreateTable
CREATE TABLE "CardGoal" (
    "cardId" TEXT NOT NULL,
    "goalId" TEXT NOT NULL,

    CONSTRAINT "CardGoal_pkey" PRIMARY KEY ("cardId","goalId")
);

-- CreateTable
CREATE TABLE "CardObjective" (
    "cardId" TEXT NOT NULL,
    "objectiveId" TEXT NOT NULL,

    CONSTRAINT "CardObjective_pkey" PRIMARY KEY ("cardId","objectiveId")
);

-- CreateTable
CREATE TABLE "DiagnosticSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "languageId" TEXT NOT NULL,
    "status" "DiagnosticStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiagnosticSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CardAttempt" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "cardId" TEXT NOT NULL,
    "languageId" TEXT NOT NULL,
    "diagnosticSessionId" TEXT,
    "kind" "AttemptKind" NOT NULL DEFAULT 'PRACTICE',
    "status" "AttemptStatus" NOT NULL DEFAULT 'STARTED',
    "cardContentVersion" INTEGER NOT NULL,
    "rawAnswer" JSONB,
    "hintUsed" BOOLEAN NOT NULL DEFAULT false,
    "assistanceLevel" INTEGER NOT NULL DEFAULT 0,
    "attemptScore" DOUBLE PRECISION,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "submittedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CardAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Evaluation" (
    "id" TEXT NOT NULL,
    "attemptId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "overallScore" DOUBLE PRECISION NOT NULL,
    "dimensionScores" JSONB NOT NULL,
    "dimensionConfidence" JSONB NOT NULL,
    "supportingEvidence" JSONB NOT NULL,
    "detectedErrors" JSONB NOT NULL,
    "suggestedCorrections" JSONB NOT NULL,
    "positiveObservations" JSONB NOT NULL,
    "learnerFeedback" TEXT NOT NULL,
    "suggestedNextObjectiveId" TEXT,
    "evaluatorKind" "EvaluatorKind" NOT NULL,
    "provider" TEXT,
    "model" TEXT,
    "promptVersion" TEXT,
    "rubricVersion" TEXT NOT NULL,
    "evaluationLogicVersion" TEXT NOT NULL,
    "unofficialExamScore" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Evaluation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LearnerSkillState" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "languageId" TEXT NOT NULL,
    "skillId" TEXT NOT NULL,
    "estimatedAbility" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "confidence" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "evidenceCount" INTEGER NOT NULL DEFAULT 0,
    "lastAssessedAt" TIMESTAMP(3),
    "lastPracticedAt" TIMESTAMP(3),
    "trend" "SkillTrend" NOT NULL DEFAULT 'UNKNOWN',
    "status" "LearnerSkillStatus" NOT NULL DEFAULT 'UNASSESSED',
    "priority" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LearnerSkillState_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SkillEvidence" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "languageId" TEXT NOT NULL,
    "skillId" TEXT NOT NULL,
    "objectiveId" TEXT,
    "attemptId" TEXT,
    "evaluationId" TEXT,
    "interviewSessionId" TEXT,
    "evidenceType" TEXT NOT NULL,
    "observedBehavior" TEXT NOT NULL,
    "polarity" "EvidencePolarity" NOT NULL,
    "modality" "EvidenceModality" NOT NULL,
    "severity" DOUBLE PRECISION NOT NULL,
    "evaluatorConfidence" DOUBLE PRECISION NOT NULL,
    "hintUsed" BOOLEAN NOT NULL DEFAULT false,
    "context" JSONB NOT NULL,
    "evaluationVersion" TEXT NOT NULL,
    "supersededById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SkillEvidence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SkillStateHistory" (
    "id" TEXT NOT NULL,
    "learnerSkillStateId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "previousAbility" DOUBLE PRECISION NOT NULL,
    "newAbility" DOUBLE PRECISION NOT NULL,
    "previousConfidence" DOUBLE PRECISION NOT NULL,
    "newConfidence" DOUBLE PRECISION NOT NULL,
    "previousStatus" "LearnerSkillStatus" NOT NULL,
    "newStatus" "LearnerSkillStatus" NOT NULL,
    "reason" TEXT NOT NULL,
    "triggerEvidenceId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SkillStateHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WeaknessHypothesis" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "languageId" TEXT NOT NULL,
    "skillId" TEXT NOT NULL,
    "objectiveId" TEXT,
    "objectiveKey" TEXT NOT NULL DEFAULT '',
    "status" "WeaknessStatus" NOT NULL DEFAULT 'SUSPECTED',
    "confidence" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "summary" TEXT NOT NULL,
    "positiveCount" INTEGER NOT NULL DEFAULT 0,
    "negativeCount" INTEGER NOT NULL DEFAULT 0,
    "firstObservedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastObservedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WeaknessHypothesis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WeaknessHypothesisTransition" (
    "id" TEXT NOT NULL,
    "hypothesisId" TEXT NOT NULL,
    "fromStatus" "WeaknessStatus",
    "toStatus" "WeaknessStatus" NOT NULL,
    "reason" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WeaknessHypothesisTransition_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WeaknessHypothesisEvidence" (
    "hypothesisId" TEXT NOT NULL,
    "evidenceId" TEXT NOT NULL,

    CONSTRAINT "WeaknessHypothesisEvidence_pkey" PRIMARY KEY ("hypothesisId","evidenceId")
);

-- CreateTable
CREATE TABLE "UserCardState" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "cardId" TEXT NOT NULL,
    "lastReviewedAt" TIMESTAMP(3),
    "lastScore" DOUBLE PRECISION,
    "exposureCount" INTEGER NOT NULL DEFAULT 0,
    "suspended" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserCardState_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReviewSchedule" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "cardId" TEXT NOT NULL,
    "nextReviewAt" TIMESTAMP(3) NOT NULL,
    "lastReviewedAt" TIMESTAMP(3),
    "reviewCount" INTEGER NOT NULL DEFAULT 0,
    "consecutiveSuccesses" INTEGER NOT NULL DEFAULT 0,
    "intervalDays" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "difficulty" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "lastRecallQuality" "RecallQuality",
    "lastHintUsed" BOOLEAN NOT NULL DEFAULT false,
    "algorithmVersion" TEXT NOT NULL,
    "status" "ReviewScheduleStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReviewSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NotificationPreference" (
    "userId" TEXT NOT NULL,
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "inAppEnabled" BOOLEAN NOT NULL DEFAULT true,
    "emailEnabled" BOOLEAN NOT NULL DEFAULT false,
    "webPushEnabled" BOOLEAN NOT NULL DEFAULT false,
    "quietHoursStart" TEXT,
    "quietHoursEnd" TEXT,
    "reviewReminders" BOOLEAN NOT NULL DEFAULT true,
    "userReminders" BOOLEAN NOT NULL DEFAULT true,
    "generalNotifications" BOOLEAN NOT NULL DEFAULT true,
    "locale" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NotificationPreference_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" "NotificationKind" NOT NULL,
    "channel" "NotificationChannel" NOT NULL,
    "subjectType" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "scheduledFor" TIMESTAMP(3) NOT NULL,
    "status" "NotificationDeliveryStatus" NOT NULL DEFAULT 'PENDING',
    "idempotencyKey" TEXT NOT NULL,
    "deliveredAt" TIMESTAMP(3),
    "lastError" TEXT,
    "attemptCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PromptVersion" (
    "id" TEXT NOT NULL,
    "promptId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "contentHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PromptVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContentGenerationJob" (
    "id" TEXT NOT NULL,
    "requestedByUserId" TEXT,
    "languageId" TEXT NOT NULL,
    "cardType" "CardType" NOT NULL,
    "status" "GenerationJobStatus" NOT NULL DEFAULT 'PENDING',
    "request" JSONB NOT NULL,
    "resultCardId" TEXT,
    "error" TEXT,
    "attemptCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContentGenerationJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AIUsage" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "operation" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "promptId" TEXT,
    "promptVersion" TEXT,
    "inputTokens" INTEGER NOT NULL DEFAULT 0,
    "outputTokens" INTEGER NOT NULL DEFAULT 0,
    "costUsd" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "latencyMs" INTEGER NOT NULL DEFAULT 0,
    "retryCount" INTEGER NOT NULL DEFAULT 0,
    "validationPassed" BOOLEAN NOT NULL,
    "validationError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AIUsage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InterviewSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "languageId" TEXT NOT NULL,
    "type" "InterviewType" NOT NULL,
    "mode" "InterviewMode" NOT NULL DEFAULT 'TEXT',
    "status" "InterviewStatus" NOT NULL DEFAULT 'CREATED',
    "jobTitle" TEXT,
    "topic" TEXT,
    "industry" TEXT,
    "difficulty" INTEGER NOT NULL,
    "durationMinutes" INTEGER,
    "communicationStyle" TEXT,
    "customContext" TEXT,
    "startedAt" TIMESTAMP(3),
    "endedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InterviewSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InterviewMessage" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "role" "InterviewMessageRole" NOT NULL,
    "content" TEXT NOT NULL,
    "audioAssetId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InterviewMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InterviewEvaluation" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "overallScore" DOUBLE PRECISION NOT NULL,
    "skillScores" JSONB NOT NULL,
    "strengths" JSONB NOT NULL,
    "weaknesses" JSONB NOT NULL,
    "mistakes" JSONB NOT NULL,
    "suggestedCorrections" JSONB NOT NULL,
    "sampleAnswers" JSONB NOT NULL,
    "recommendedObjectives" JSONB NOT NULL,
    "report" JSONB NOT NULL,
    "rubricVersion" TEXT NOT NULL,
    "unofficialScore" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InterviewEvaluation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AudioAsset" (
    "id" TEXT NOT NULL,
    "ownerUserId" TEXT,
    "languageId" TEXT,
    "purpose" "AudioPurpose" NOT NULL,
    "storageKey" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "durationMs" INTEGER,
    "byteSize" INTEGER,
    "cacheKey" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AudioAsset_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LearnerProfile_nativeLanguageId_idx" ON "LearnerProfile"("nativeLanguageId");

-- CreateIndex
CREATE INDEX "LearnerProfile_explanationLanguageId_idx" ON "LearnerProfile"("explanationLanguageId");

-- CreateIndex
CREATE INDEX "LearnerProfile_interfaceLanguageId_idx" ON "LearnerProfile"("interfaceLanguageId");

-- CreateIndex
CREATE UNIQUE INDEX "Language_code_key" ON "Language"("code");

-- CreateIndex
CREATE INDEX "Language_isActive_idx" ON "Language"("isActive");

-- CreateIndex
CREATE INDEX "UserLanguage_languageId_idx" ON "UserLanguage"("languageId");

-- CreateIndex
CREATE UNIQUE INDEX "UserLanguage_userId_languageId_key" ON "UserLanguage"("userId", "languageId");

-- CreateIndex
CREATE UNIQUE INDEX "LearningGoal_slug_key" ON "LearningGoal"("slug");

-- CreateIndex
CREATE INDEX "LearningGoal_category_idx" ON "LearningGoal"("category");

-- CreateIndex
CREATE INDEX "LearningGoal_createdByUserId_idx" ON "LearningGoal"("createdByUserId");

-- CreateIndex
CREATE INDEX "UserLearningGoal_goalId_idx" ON "UserLearningGoal"("goalId");

-- CreateIndex
CREATE INDEX "UserLearningGoal_languageId_idx" ON "UserLearningGoal"("languageId");

-- CreateIndex
CREATE UNIQUE INDEX "UserLearningGoal_userId_goalId_languageId_key" ON "UserLearningGoal"("userId", "goalId", "languageId");

-- CreateIndex
CREATE INDEX "GoalSkill_skillId_idx" ON "GoalSkill"("skillId");

-- CreateIndex
CREATE UNIQUE INDEX "Topic_slug_key" ON "Topic"("slug");

-- CreateIndex
CREATE INDEX "Topic_createdByUserId_idx" ON "Topic"("createdByUserId");

-- CreateIndex
CREATE INDEX "UserTopicPreference_topicId_idx" ON "UserTopicPreference"("topicId");

-- CreateIndex
CREATE INDEX "UserTopicPreference_languageId_idx" ON "UserTopicPreference"("languageId");

-- CreateIndex
CREATE UNIQUE INDEX "UserTopicPreference_userId_topicId_languageId_key" ON "UserTopicPreference"("userId", "topicId", "languageId");

-- CreateIndex
CREATE UNIQUE INDEX "Skill_slug_key" ON "Skill"("slug");

-- CreateIndex
CREATE INDEX "Skill_parentId_idx" ON "Skill"("parentId");

-- CreateIndex
CREATE INDEX "Skill_languageId_idx" ON "Skill"("languageId");

-- CreateIndex
CREATE INDEX "LearningObjective_parentId_idx" ON "LearningObjective"("parentId");

-- CreateIndex
CREATE INDEX "LearningObjective_languageId_idx" ON "LearningObjective"("languageId");

-- CreateIndex
CREATE UNIQUE INDEX "LearningObjective_skillId_slug_languageCode_key" ON "LearningObjective"("skillId", "slug", "languageCode");

-- CreateIndex
CREATE INDEX "Card_languageId_cardType_difficulty_status_idx" ON "Card"("languageId", "cardType", "difficulty", "status");

-- CreateIndex
CREATE INDEX "Card_status_visibility_idx" ON "Card"("status", "visibility");

-- CreateIndex
CREATE INDEX "Card_ownerUserId_idx" ON "Card"("ownerUserId");

-- CreateIndex
CREATE UNIQUE INDEX "Card_languageId_cardType_contentHash_key" ON "Card"("languageId", "cardType", "contentHash");

-- CreateIndex
CREATE INDEX "CardSkill_skillId_idx" ON "CardSkill"("skillId");

-- CreateIndex
CREATE INDEX "CardTopic_topicId_idx" ON "CardTopic"("topicId");

-- CreateIndex
CREATE INDEX "CardGoal_goalId_idx" ON "CardGoal"("goalId");

-- CreateIndex
CREATE INDEX "CardObjective_objectiveId_idx" ON "CardObjective"("objectiveId");

-- CreateIndex
CREATE INDEX "DiagnosticSession_userId_languageId_status_idx" ON "DiagnosticSession"("userId", "languageId", "status");

-- CreateIndex
CREATE INDEX "CardAttempt_userId_createdAt_idx" ON "CardAttempt"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "CardAttempt_cardId_idx" ON "CardAttempt"("cardId");

-- CreateIndex
CREATE INDEX "CardAttempt_languageId_idx" ON "CardAttempt"("languageId");

-- CreateIndex
CREATE INDEX "CardAttempt_diagnosticSessionId_idx" ON "CardAttempt"("diagnosticSessionId");

-- CreateIndex
CREATE INDEX "CardAttempt_userId_kind_status_idx" ON "CardAttempt"("userId", "kind", "status");

-- CreateIndex
CREATE INDEX "Evaluation_suggestedNextObjectiveId_idx" ON "Evaluation"("suggestedNextObjectiveId");

-- CreateIndex
CREATE UNIQUE INDEX "Evaluation_attemptId_version_key" ON "Evaluation"("attemptId", "version");

-- CreateIndex
CREATE INDEX "LearnerSkillState_userId_languageId_status_idx" ON "LearnerSkillState"("userId", "languageId", "status");

-- CreateIndex
CREATE INDEX "LearnerSkillState_skillId_idx" ON "LearnerSkillState"("skillId");

-- CreateIndex
CREATE UNIQUE INDEX "LearnerSkillState_userId_languageId_skillId_key" ON "LearnerSkillState"("userId", "languageId", "skillId");

-- CreateIndex
CREATE UNIQUE INDEX "SkillEvidence_supersededById_key" ON "SkillEvidence"("supersededById");

-- CreateIndex
CREATE INDEX "SkillEvidence_userId_languageId_skillId_createdAt_idx" ON "SkillEvidence"("userId", "languageId", "skillId", "createdAt");

-- CreateIndex
CREATE INDEX "SkillEvidence_attemptId_idx" ON "SkillEvidence"("attemptId");

-- CreateIndex
CREATE INDEX "SkillEvidence_evaluationId_idx" ON "SkillEvidence"("evaluationId");

-- CreateIndex
CREATE INDEX "SkillEvidence_interviewSessionId_idx" ON "SkillEvidence"("interviewSessionId");

-- CreateIndex
CREATE INDEX "SkillEvidence_objectiveId_idx" ON "SkillEvidence"("objectiveId");

-- CreateIndex
CREATE INDEX "SkillStateHistory_learnerSkillStateId_createdAt_idx" ON "SkillStateHistory"("learnerSkillStateId", "createdAt");

-- CreateIndex
CREATE INDEX "SkillStateHistory_userId_createdAt_idx" ON "SkillStateHistory"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "WeaknessHypothesis_userId_languageId_status_idx" ON "WeaknessHypothesis"("userId", "languageId", "status");

-- CreateIndex
CREATE INDEX "WeaknessHypothesis_skillId_idx" ON "WeaknessHypothesis"("skillId");

-- CreateIndex
CREATE UNIQUE INDEX "WeaknessHypothesis_userId_languageId_skillId_objectiveKey_key" ON "WeaknessHypothesis"("userId", "languageId", "skillId", "objectiveKey");

-- CreateIndex
CREATE INDEX "WeaknessHypothesisTransition_hypothesisId_createdAt_idx" ON "WeaknessHypothesisTransition"("hypothesisId", "createdAt");

-- CreateIndex
CREATE INDEX "WeaknessHypothesisEvidence_evidenceId_idx" ON "WeaknessHypothesisEvidence"("evidenceId");

-- CreateIndex
CREATE INDEX "UserCardState_cardId_idx" ON "UserCardState"("cardId");

-- CreateIndex
CREATE UNIQUE INDEX "UserCardState_userId_cardId_key" ON "UserCardState"("userId", "cardId");

-- CreateIndex
CREATE INDEX "ReviewSchedule_userId_nextReviewAt_idx" ON "ReviewSchedule"("userId", "nextReviewAt");

-- CreateIndex
CREATE INDEX "ReviewSchedule_userId_status_nextReviewAt_idx" ON "ReviewSchedule"("userId", "status", "nextReviewAt");

-- CreateIndex
CREATE INDEX "ReviewSchedule_cardId_idx" ON "ReviewSchedule"("cardId");

-- CreateIndex
CREATE UNIQUE INDEX "ReviewSchedule_userId_cardId_key" ON "ReviewSchedule"("userId", "cardId");

-- CreateIndex
CREATE UNIQUE INDEX "Notification_idempotencyKey_key" ON "Notification"("idempotencyKey");

-- CreateIndex
CREATE INDEX "Notification_userId_status_scheduledFor_idx" ON "Notification"("userId", "status", "scheduledFor");

-- CreateIndex
CREATE INDEX "Notification_status_scheduledFor_idx" ON "Notification"("status", "scheduledFor");

-- CreateIndex
CREATE INDEX "PromptVersion_promptId_idx" ON "PromptVersion"("promptId");

-- CreateIndex
CREATE UNIQUE INDEX "PromptVersion_promptId_version_key" ON "PromptVersion"("promptId", "version");

-- CreateIndex
CREATE INDEX "ContentGenerationJob_status_createdAt_idx" ON "ContentGenerationJob"("status", "createdAt");

-- CreateIndex
CREATE INDEX "ContentGenerationJob_requestedByUserId_idx" ON "ContentGenerationJob"("requestedByUserId");

-- CreateIndex
CREATE INDEX "ContentGenerationJob_languageId_cardType_idx" ON "ContentGenerationJob"("languageId", "cardType");

-- CreateIndex
CREATE INDEX "ContentGenerationJob_resultCardId_idx" ON "ContentGenerationJob"("resultCardId");

-- CreateIndex
CREATE INDEX "AIUsage_createdAt_idx" ON "AIUsage"("createdAt");

-- CreateIndex
CREATE INDEX "AIUsage_userId_createdAt_idx" ON "AIUsage"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "AIUsage_operation_createdAt_idx" ON "AIUsage"("operation", "createdAt");

-- CreateIndex
CREATE INDEX "AIUsage_provider_model_idx" ON "AIUsage"("provider", "model");

-- CreateIndex
CREATE INDEX "InterviewSession_userId_createdAt_idx" ON "InterviewSession"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "InterviewSession_languageId_idx" ON "InterviewSession"("languageId");

-- CreateIndex
CREATE INDEX "InterviewSession_status_idx" ON "InterviewSession"("status");

-- CreateIndex
CREATE INDEX "InterviewMessage_sessionId_createdAt_idx" ON "InterviewMessage"("sessionId", "createdAt");

-- CreateIndex
CREATE INDEX "InterviewMessage_audioAssetId_idx" ON "InterviewMessage"("audioAssetId");

-- CreateIndex
CREATE UNIQUE INDEX "InterviewEvaluation_sessionId_version_key" ON "InterviewEvaluation"("sessionId", "version");

-- CreateIndex
CREATE UNIQUE INDEX "AudioAsset_storageKey_key" ON "AudioAsset"("storageKey");

-- CreateIndex
CREATE INDEX "AudioAsset_ownerUserId_idx" ON "AudioAsset"("ownerUserId");

-- CreateIndex
CREATE INDEX "AudioAsset_cacheKey_idx" ON "AudioAsset"("cacheKey");

-- CreateIndex
CREATE INDEX "AudioAsset_purpose_idx" ON "AudioAsset"("purpose");

-- AddForeignKey
ALTER TABLE "LearnerProfile" ADD CONSTRAINT "LearnerProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LearnerProfile" ADD CONSTRAINT "LearnerProfile_nativeLanguageId_fkey" FOREIGN KEY ("nativeLanguageId") REFERENCES "Language"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LearnerProfile" ADD CONSTRAINT "LearnerProfile_explanationLanguageId_fkey" FOREIGN KEY ("explanationLanguageId") REFERENCES "Language"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LearnerProfile" ADD CONSTRAINT "LearnerProfile_interfaceLanguageId_fkey" FOREIGN KEY ("interfaceLanguageId") REFERENCES "Language"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserLanguage" ADD CONSTRAINT "UserLanguage_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserLanguage" ADD CONSTRAINT "UserLanguage_languageId_fkey" FOREIGN KEY ("languageId") REFERENCES "Language"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LearningGoal" ADD CONSTRAINT "LearningGoal_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserLearningGoal" ADD CONSTRAINT "UserLearningGoal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserLearningGoal" ADD CONSTRAINT "UserLearningGoal_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "LearningGoal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserLearningGoal" ADD CONSTRAINT "UserLearningGoal_languageId_fkey" FOREIGN KEY ("languageId") REFERENCES "Language"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoalSkill" ADD CONSTRAINT "GoalSkill_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "LearningGoal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoalSkill" ADD CONSTRAINT "GoalSkill_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Topic" ADD CONSTRAINT "Topic_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserTopicPreference" ADD CONSTRAINT "UserTopicPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserTopicPreference" ADD CONSTRAINT "UserTopicPreference_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "Topic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserTopicPreference" ADD CONSTRAINT "UserTopicPreference_languageId_fkey" FOREIGN KEY ("languageId") REFERENCES "Language"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Skill" ADD CONSTRAINT "Skill_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Skill"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Skill" ADD CONSTRAINT "Skill_languageId_fkey" FOREIGN KEY ("languageId") REFERENCES "Language"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LearningObjective" ADD CONSTRAINT "LearningObjective_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LearningObjective" ADD CONSTRAINT "LearningObjective_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "LearningObjective"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LearningObjective" ADD CONSTRAINT "LearningObjective_languageId_fkey" FOREIGN KEY ("languageId") REFERENCES "Language"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Card" ADD CONSTRAINT "Card_languageId_fkey" FOREIGN KEY ("languageId") REFERENCES "Language"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Card" ADD CONSTRAINT "Card_ownerUserId_fkey" FOREIGN KEY ("ownerUserId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CardSkill" ADD CONSTRAINT "CardSkill_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CardSkill" ADD CONSTRAINT "CardSkill_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CardTopic" ADD CONSTRAINT "CardTopic_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CardTopic" ADD CONSTRAINT "CardTopic_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "Topic"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CardGoal" ADD CONSTRAINT "CardGoal_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CardGoal" ADD CONSTRAINT "CardGoal_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "LearningGoal"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CardObjective" ADD CONSTRAINT "CardObjective_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CardObjective" ADD CONSTRAINT "CardObjective_objectiveId_fkey" FOREIGN KEY ("objectiveId") REFERENCES "LearningObjective"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiagnosticSession" ADD CONSTRAINT "DiagnosticSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiagnosticSession" ADD CONSTRAINT "DiagnosticSession_languageId_fkey" FOREIGN KEY ("languageId") REFERENCES "Language"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CardAttempt" ADD CONSTRAINT "CardAttempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CardAttempt" ADD CONSTRAINT "CardAttempt_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CardAttempt" ADD CONSTRAINT "CardAttempt_languageId_fkey" FOREIGN KEY ("languageId") REFERENCES "Language"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CardAttempt" ADD CONSTRAINT "CardAttempt_diagnosticSessionId_fkey" FOREIGN KEY ("diagnosticSessionId") REFERENCES "DiagnosticSession"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Evaluation" ADD CONSTRAINT "Evaluation_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "CardAttempt"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Evaluation" ADD CONSTRAINT "Evaluation_suggestedNextObjectiveId_fkey" FOREIGN KEY ("suggestedNextObjectiveId") REFERENCES "LearningObjective"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LearnerSkillState" ADD CONSTRAINT "LearnerSkillState_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LearnerSkillState" ADD CONSTRAINT "LearnerSkillState_languageId_fkey" FOREIGN KEY ("languageId") REFERENCES "Language"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LearnerSkillState" ADD CONSTRAINT "LearnerSkillState_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillEvidence" ADD CONSTRAINT "SkillEvidence_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillEvidence" ADD CONSTRAINT "SkillEvidence_languageId_fkey" FOREIGN KEY ("languageId") REFERENCES "Language"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillEvidence" ADD CONSTRAINT "SkillEvidence_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillEvidence" ADD CONSTRAINT "SkillEvidence_objectiveId_fkey" FOREIGN KEY ("objectiveId") REFERENCES "LearningObjective"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillEvidence" ADD CONSTRAINT "SkillEvidence_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "CardAttempt"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillEvidence" ADD CONSTRAINT "SkillEvidence_evaluationId_fkey" FOREIGN KEY ("evaluationId") REFERENCES "Evaluation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillEvidence" ADD CONSTRAINT "SkillEvidence_interviewSessionId_fkey" FOREIGN KEY ("interviewSessionId") REFERENCES "InterviewSession"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillEvidence" ADD CONSTRAINT "SkillEvidence_supersededById_fkey" FOREIGN KEY ("supersededById") REFERENCES "SkillEvidence"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillStateHistory" ADD CONSTRAINT "SkillStateHistory_learnerSkillStateId_fkey" FOREIGN KEY ("learnerSkillStateId") REFERENCES "LearnerSkillState"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillStateHistory" ADD CONSTRAINT "SkillStateHistory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeaknessHypothesis" ADD CONSTRAINT "WeaknessHypothesis_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeaknessHypothesis" ADD CONSTRAINT "WeaknessHypothesis_languageId_fkey" FOREIGN KEY ("languageId") REFERENCES "Language"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeaknessHypothesis" ADD CONSTRAINT "WeaknessHypothesis_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeaknessHypothesis" ADD CONSTRAINT "WeaknessHypothesis_objectiveId_fkey" FOREIGN KEY ("objectiveId") REFERENCES "LearningObjective"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeaknessHypothesisTransition" ADD CONSTRAINT "WeaknessHypothesisTransition_hypothesisId_fkey" FOREIGN KEY ("hypothesisId") REFERENCES "WeaknessHypothesis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeaknessHypothesisEvidence" ADD CONSTRAINT "WeaknessHypothesisEvidence_hypothesisId_fkey" FOREIGN KEY ("hypothesisId") REFERENCES "WeaknessHypothesis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeaknessHypothesisEvidence" ADD CONSTRAINT "WeaknessHypothesisEvidence_evidenceId_fkey" FOREIGN KEY ("evidenceId") REFERENCES "SkillEvidence"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserCardState" ADD CONSTRAINT "UserCardState_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserCardState" ADD CONSTRAINT "UserCardState_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewSchedule" ADD CONSTRAINT "ReviewSchedule_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewSchedule" ADD CONSTRAINT "ReviewSchedule_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NotificationPreference" ADD CONSTRAINT "NotificationPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContentGenerationJob" ADD CONSTRAINT "ContentGenerationJob_requestedByUserId_fkey" FOREIGN KEY ("requestedByUserId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContentGenerationJob" ADD CONSTRAINT "ContentGenerationJob_languageId_fkey" FOREIGN KEY ("languageId") REFERENCES "Language"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContentGenerationJob" ADD CONSTRAINT "ContentGenerationJob_resultCardId_fkey" FOREIGN KEY ("resultCardId") REFERENCES "Card"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AIUsage" ADD CONSTRAINT "AIUsage_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InterviewSession" ADD CONSTRAINT "InterviewSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InterviewSession" ADD CONSTRAINT "InterviewSession_languageId_fkey" FOREIGN KEY ("languageId") REFERENCES "Language"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InterviewMessage" ADD CONSTRAINT "InterviewMessage_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "InterviewSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InterviewMessage" ADD CONSTRAINT "InterviewMessage_audioAssetId_fkey" FOREIGN KEY ("audioAssetId") REFERENCES "AudioAsset"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InterviewEvaluation" ADD CONSTRAINT "InterviewEvaluation_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "InterviewSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AudioAsset" ADD CONSTRAINT "AudioAsset_ownerUserId_fkey" FOREIGN KEY ("ownerUserId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AudioAsset" ADD CONSTRAINT "AudioAsset_languageId_fkey" FOREIGN KEY ("languageId") REFERENCES "Language"("id") ON DELETE SET NULL ON UPDATE CASCADE;
