import type { NotificationChannel, NotificationKind } from "@/generated/prisma/client";

export function notificationIdempotencyKey(input: {
  userId: string;
  kind: NotificationKind;
  subjectId: string;
  scheduledFor: Date;
  channel: NotificationChannel;
}): string {
  return `${input.userId}:${input.kind}:${input.subjectId}:${input.scheduledFor.toISOString()}:${input.channel}`;
}
