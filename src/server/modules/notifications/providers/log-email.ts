import type { NotificationProvider, NotificationRequest, NotificationResult } from "../types";

export class LogEmailNotificationProvider implements NotificationProvider {
  readonly channel = "EMAIL" as const;
  readonly id = "log-email";

  async send(notification: NotificationRequest): Promise<NotificationResult> {
    console.info("[notification:email]", {
      notificationId: notification.notificationId,
      userId: notification.userId,
      subjectType: notification.subjectType,
    });
    return { ok: true, provider: this.id, retryable: false };
  }
}
