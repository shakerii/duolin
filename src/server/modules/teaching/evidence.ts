import type { Prisma } from "@/generated/prisma/client";
import { polarityFromScore } from "@/server/modules/skills/evidence";

export { polarityFromScore };

export function recordEvidenceContext(input: {
  teachingSessionId: string;
  mistakeType: string;
  strategy: string;
}): Prisma.InputJsonValue {
  return {
    kind: "TEACHING_CHECK",
    teachingSessionId: input.teachingSessionId,
    mistakeType: input.mistakeType,
    strategy: input.strategy,
  };
}
