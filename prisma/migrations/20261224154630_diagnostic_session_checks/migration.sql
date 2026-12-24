ALTER TABLE "DiagnosticSession" ADD CONSTRAINT "DiagnosticSession_current_index_nonnegative" CHECK ("currentIndex" >= 0);
ALTER TABLE "DiagnosticSession" ADD CONSTRAINT "DiagnosticSession_item_limit_positive" CHECK ("itemLimit" >= 1);
ALTER TABLE "CardAttempt" ADD CONSTRAINT "CardAttempt_diagnostic_requires_session" CHECK ("kind" <> 'DIAGNOSTIC' OR "diagnosticSessionId" IS NOT NULL);
