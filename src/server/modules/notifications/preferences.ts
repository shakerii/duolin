import type { PrismaClient } from "@/generated/prisma/client";
import { getRuntimePrisma } from "@/server/db/runtime-client";
import type { TransactionClient } from "@/server/db/transaction";
import type { SaveNotificationPreferencesInput } from "./schemas";

export type NotificationDb = PrismaClient | TransactionClient;

export type NotificationPreferenceView = {
  timezone: string;
  inAppEnabled: boolean;
  emailEnabled: boolean;
  webPushEnabled: boolean;
  quietHoursStart: string | null;
  quietHoursEnd: string | null;
  reviewReminders: boolean;
  userReminders: boolean;
  generalNotifications: boolean;
  locale: string | null;
};

export async function getOrCreateNotificationPreferences(
  userId: string,
  db: NotificationDb = getRuntimePrisma(),
): Promise<NotificationPreferenceView> {
  const existing = await db.notificationPreference.findUnique({ where: { userId } });
  if (existing) {
    return toPreferenceView(existing);
  }

  const profile = await db.learnerProfile.findUnique({
    where: { userId },
    select: { timezone: true },
  });
  const created = await db.notificationPreference.create({
    data: {
      userId,
      timezone: profile?.timezone || "UTC",
    },
  });
  return toPreferenceView(created);
}

export async function saveNotificationPreferences(
  userId: string,
  input: SaveNotificationPreferencesInput,
  db: NotificationDb = getRuntimePrisma(),
): Promise<NotificationPreferenceView> {
  const timezone = input.timezone.trim();
  const quietHoursStart = emptyToNull(input.quietHoursStart);
  const quietHoursEnd = emptyToNull(input.quietHoursEnd);

  const [preference] = await Promise.all([
    db.notificationPreference.upsert({
      where: { userId },
      create: {
        userId,
        timezone,
        inAppEnabled: input.inAppEnabled,
        emailEnabled: input.emailEnabled,
        webPushEnabled: input.webPushEnabled,
        quietHoursStart,
        quietHoursEnd,
        reviewReminders: input.reviewReminders,
        userReminders: input.userReminders,
        generalNotifications: input.generalNotifications,
      },
      update: {
        timezone,
        inAppEnabled: input.inAppEnabled,
        emailEnabled: input.emailEnabled,
        webPushEnabled: input.webPushEnabled,
        quietHoursStart,
        quietHoursEnd,
        reviewReminders: input.reviewReminders,
        userReminders: input.userReminders,
        generalNotifications: input.generalNotifications,
      },
    }),
    db.learnerProfile.updateMany({
      where: { userId },
      data: { timezone },
    }),
  ]);

  return toPreferenceView(preference);
}

export function enabledChannels(preference: NotificationPreferenceView) {
  return [
    preference.inAppEnabled ? ("IN_APP" as const) : null,
    preference.emailEnabled ? ("EMAIL" as const) : null,
    preference.webPushEnabled ? ("WEB_PUSH" as const) : null,
  ].filter((channel): channel is "IN_APP" | "EMAIL" | "WEB_PUSH" => channel !== null);
}

export function kindEnabled(
  preference: NotificationPreferenceView,
  kind: "LEARNING_REVIEW" | "USER_REMINDER" | "GENERAL",
): boolean {
  if (kind === "LEARNING_REVIEW") {
    return preference.reviewReminders;
  }
  if (kind === "USER_REMINDER") {
    return preference.userReminders;
  }
  return preference.generalNotifications;
}

function emptyToNull(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function toPreferenceView(row: {
  timezone: string;
  inAppEnabled: boolean;
  emailEnabled: boolean;
  webPushEnabled: boolean;
  quietHoursStart: string | null;
  quietHoursEnd: string | null;
  reviewReminders: boolean;
  userReminders: boolean;
  generalNotifications: boolean;
  locale: string | null;
}): NotificationPreferenceView {
  return {
    timezone: row.timezone,
    inAppEnabled: row.inAppEnabled,
    emailEnabled: row.emailEnabled,
    webPushEnabled: row.webPushEnabled,
    quietHoursStart: row.quietHoursStart,
    quietHoursEnd: row.quietHoursEnd,
    reviewReminders: row.reviewReminders,
    userReminders: row.userReminders,
    generalNotifications: row.generalNotifications,
    locale: row.locale,
  };
}
