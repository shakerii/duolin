import type { NotificationProvider, NotificationRequest, NotificationResult } from "../types";

export class LogWebPushNotificationProvider implements NotificationProvider {
  readonly channel = "WEB_PUSH" as const;
  readonly id = "log-web-push";

  async send(notification: NotificationRequest): Promise<NotificationResult> {
    console.info("[notification:web-push]", {
      notificationId: notification.notificationId,
      userId: notification.userId,
      subjectType: notification.subjectType,
    });
    return { ok: true, provider: this.id, retryable: false };
  }
}
