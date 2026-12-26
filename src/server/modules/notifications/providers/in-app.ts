import type { NotificationProvider, NotificationRequest, NotificationResult } from "../types";

export class InAppNotificationProvider implements NotificationProvider {
  readonly channel = "IN_APP" as const;
  readonly id = "in-app";

  async send(notification: NotificationRequest): Promise<NotificationResult> {
    void notification;
    return { ok: true, provider: this.id, retryable: false };
  }
}
