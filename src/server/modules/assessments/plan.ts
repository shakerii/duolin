import { z } from "zod";
import { DIAGNOSTIC_TOP_LEVEL_SKILLS } from "./diagnostic-item";

export const diagnosticPlanItemSchema = z.object({
  cardId: z.string().min(1),
  topLevelSkill: z.enum(DIAGNOSTIC_TOP_LEVEL_SKILLS),
  difficulty: z.number(),
});

export const diagnosticPlanSchema = z.array(diagnosticPlanItemSchema);

export type DiagnosticPlanItem = z.infer<typeof diagnosticPlanItemSchema>;

export function parseDiagnosticPlan(value: unknown): DiagnosticPlanItem[] {
  return diagnosticPlanSchema.parse(value ?? []);
}
