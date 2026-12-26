import type { NotificationChannel } from "@/generated/prisma/client";

export type NotificationRequest = {
  notificationId: string;
  userId: string;
  channel: NotificationChannel;
  title: string;
  body: string;
  subjectType: string;
  subjectId: string;
};

export type NotificationResult = {
  ok: boolean;
  provider: string;
  retryable: boolean;
  error?: string;
};

export interface NotificationProvider {
  readonly channel: NotificationChannel;
  readonly id: string;
  send(notification: NotificationRequest): Promise<NotificationResult>;
}
