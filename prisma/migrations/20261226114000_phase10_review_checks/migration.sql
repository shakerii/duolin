-- Range checks for spaced-repetition schedules
ALTER TABLE "ReviewSchedule" ADD CONSTRAINT "ReviewSchedule_reviewCount_nonnegative" CHECK ("reviewCount" >= 0);
ALTER TABLE "ReviewSchedule" ADD CONSTRAINT "ReviewSchedule_consecutiveSuccesses_nonnegative" CHECK ("consecutiveSuccesses" >= 0);
ALTER TABLE "ReviewSchedule" ADD CONSTRAINT "ReviewSchedule_intervalDays_nonnegative" CHECK ("intervalDays" >= 0);
ALTER TABLE "ReviewSchedule" ADD CONSTRAINT "ReviewSchedule_difficulty_nonnegative" CHECK ("difficulty" >= 0);
ALTER TABLE "UserCardState" ADD CONSTRAINT "UserCardState_exposureCount_nonnegative" CHECK ("exposureCount" >= 0);
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_attemptCount_nonnegative" CHECK ("attemptCount" >= 0);
