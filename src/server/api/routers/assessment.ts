import { diagnosticLanguageSchema, submitDiagnosticAnswerSchema } from "@/server/modules/assessments/schemas";
import {
  getDiagnosticStatus,
  startOrResumeDiagnostic,
  submitDiagnosticAnswer,
} from "@/server/modules/assessments/service";
import { withDomainErrors } from "../map-error";
import { createTRPCRouter, protectedProcedure } from "../trpc";

export const assessmentRouter = createTRPCRouter({
  status: protectedProcedure.input(diagnosticLanguageSchema.optional()).query(async ({ ctx, input }) =>
    withDomainErrors(() => getDiagnosticStatus(ctx.userId, input?.languageId)),
  ),
  startOrResume: protectedProcedure
    .input(diagnosticLanguageSchema.optional())
    .mutation(async ({ ctx, input }) =>
      withDomainErrors(() => startOrResumeDiagnostic(ctx.userId, input?.languageId)),
    ),
  submit: protectedProcedure.input(submitDiagnosticAnswerSchema).mutation(async ({ ctx, input }) =>
    withDomainErrors(() => submitDiagnosticAnswer(ctx.userId, input)),
  ),
});
