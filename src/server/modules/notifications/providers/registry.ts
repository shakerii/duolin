import type { NotificationChannel } from "@/generated/prisma/client";
import type { NotificationProvider } from "../types";
import { InAppNotificationProvider } from "./in-app";
import { LogEmailNotificationProvider } from "./log-email";
import { LogWebPushNotificationProvider } from "./log-web-push";

export type NotificationProviderRegistry = Record<NotificationChannel, NotificationProvider>;

const defaultRegistry: NotificationProviderRegistry = {
  IN_APP: new InAppNotificationProvider(),
  EMAIL: new LogEmailNotificationProvider(),
  WEB_PUSH: new LogWebPushNotificationProvider(),
};

export function getNotificationProviders(
  overrides?: Partial<NotificationProviderRegistry>,
): NotificationProviderRegistry {
  return {
    IN_APP: overrides?.IN_APP ?? defaultRegistry.IN_APP,
    EMAIL: overrides?.EMAIL ?? defaultRegistry.EMAIL,
    WEB_PUSH: overrides?.WEB_PUSH ?? defaultRegistry.WEB_PUSH,
  };
}
