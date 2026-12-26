import type {
  Notification,
  NotificationChannel,
  NotificationKind,
  PrismaClient,
} from "@/generated/prisma/client";
import { getRuntimePrisma } from "@/server/db/runtime-client";
import { cursorPageArgs, normalizePageSize } from "@/server/db/pagination";
import { enqueueNotificationDelivery } from "@/server/jobs/notifications";
import { DomainError } from "@/server/modules/errors";
import { getReviewSchedule, listDueReviewSchedulesForReminders } from "@/server/modules/reviews/lookup";
import { notificationIdempotencyKey } from "./idempotency";
import {
  enabledChannels,
  getOrCreateNotificationPreferences,
  kindEnabled,
  type NotificationDb,
  type NotificationPreferenceView,
} from "./preferences";
import { getNotificationProviders, type NotificationProviderRegistry } from "./providers/registry";
import { applyQuietHours, isCurrentlyQuietHours } from "./quiet-hours";
import type { ListNotificationsInput, RequestCardReminderInput } from "./schemas";
import { reviewDueTemplate, userReminderTemplate } from "./templates";

export type NotificationDeps = {
  prisma?: PrismaClient;
  providers?: Partial<NotificationProviderRegistry>;
  enqueue?: (notificationId: string, delayMs: number) => Promise<void>;
  now?: Date;
};

const DAILY_NOTIFICATION_CAP = 30;
const DAILY_USER_REMINDER_CAP = 10;

export async function scheduleLearningReviewReminders(
  db: NotificationDb,
  input: { userId: string; cardId: string; scheduledFor: Date },
): Promise<string[]> {
  return createKindNotifications(db, {
    userId: input.userId,
    kind: "LEARNING_REVIEW",
    subjectType: "card",
    subjectId: input.cardId,
    scheduledFor: input.scheduledFor,
    copy: reviewDueTemplate(),
  });
}

export async function cancelPendingLearningReviewReminders(
  db: NotificationDb,
  userId: string,
  cardId: string,
): Promise<void> {
  await db.notification.updateMany({
    where: {
      userId,
      kind: "LEARNING_REVIEW",
      subjectType: "card",
      subjectId: cardId,
      status: { in: ["PENDING", "SCHEDULED"] },
    },
    data: { status: "CANCELLED" },
  });
}

export async function requestCardReminder(
  userId: string,
  input: RequestCardReminderInput,
  deps: NotificationDeps = {},
) {
  const prisma = deps.prisma ?? getRuntimePrisma();
  const now = deps.now ?? new Date();
  const card = await prisma.card.findFirst({
    where: {
      id: input.cardId,
      OR: [{ visibility: "SHARED" }, { visibility: "PRIVATE", ownerUserId: userId }],
    },
    select: { id: true },
  });
  if (!card) {
    throw new DomainError("NOT_FOUND", "That card is not available.");
  }

  const schedule = await getReviewSchedule(userId, input.cardId, prisma);
  const remindAt = input.remindAt ?? schedule?.nextReviewAt ?? new Date(now.getTime() + 24 * 60 * 60 * 1000);
  if (remindAt.getTime() < now.getTime() - 60_000) {
    throw new DomainError("VALIDATION", "Choose a reminder time in the future.");
  }

  const todayCount = await countUserRemindersToday(prisma, userId, now);
  if (todayCount >= DAILY_USER_REMINDER_CAP) {
    throw new DomainError("CONFLICT", "You have reached today’s reminder limit.");
  }

  const ids = await createKindNotifications(prisma, {
    userId,
    kind: "USER_REMINDER",
    subjectType: "card",
    subjectId: input.cardId,
    scheduledFor: remindAt,
    copy: userReminderTemplate(),
  });
  await enqueueCreatedNotifications(prisma, ids, deps);
  return { notificationIds: ids, remindAt };
}

export async function listInAppNotifications(
  userId: string,
  input: ListNotificationsInput = {},
  deps: NotificationDeps = {},
) {
  const prisma = deps.prisma ?? getRuntimePrisma();
  const page = cursorPageArgs(input);
  const rows = await prisma.notification.findMany({
    where: { userId, channel: "IN_APP", status: "SENT" },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: page.take,
    skip: page.skip,
    cursor: page.cursor,
  });
  const take = normalizePageSize(input.take);
  const nextCursor = rows.length === take ? rows[rows.length - 1]?.id : undefined;
  return {
    items: rows.map(toPublicNotification),
    nextCursor,
    unreadCount: await prisma.notification.count({
      where: { userId, channel: "IN_APP", status: "SENT", readAt: null },
    }),
  };
}

export async function markNotificationRead(
  userId: string,
  notificationId: string,
  deps: NotificationDeps = {},
) {
  const prisma = deps.prisma ?? getRuntimePrisma();
  const row = await prisma.notification.findUnique({ where: { id: notificationId } });
  if (!row || row.userId !== userId || row.channel !== "IN_APP") {
    throw new DomainError("NOT_FOUND", "Notification not found.");
  }
  const updated = await prisma.notification.update({
    where: { id: notificationId },
    data: { readAt: row.readAt ?? new Date() },
  });
  return toPublicNotification(updated);
}

export async function deliverNotification(notificationId: string, deps: NotificationDeps = {}) {
  const prisma = deps.prisma ?? getRuntimePrisma();
  const now = deps.now ?? new Date();
  const notification = await prisma.notification.findUnique({ where: { id: notificationId } });
  if (!notification) {
    return { skipped: true as const, reason: "missing" };
  }
  if (notification.status === "SENT" || notification.status === "CANCELLED" || notification.status === "SKIPPED") {
    return { skipped: true as const, reason: notification.status.toLowerCase() };
  }

  const preference = await getOrCreateNotificationPreferences(notification.userId, prisma);
  if (!kindEnabled(preference, notification.kind) || !channelEnabled(preference, notification.channel)) {
    await prisma.notification.update({
      where: { id: notification.id },
      data: { status: "SKIPPED", lastError: null },
    });
    return { skipped: true as const, reason: "opt-out" };
  }

  if (notification.scheduledFor.getTime() > now.getTime()) {
    await prisma.notification.update({
      where: { id: notification.id },
      data: { status: "SCHEDULED" },
    });
    await enqueueCreatedNotifications(prisma, [notification.id], deps);
    return { skipped: true as const, reason: "not-due" };
  }

  if (isCurrentlyQuietHours(now, preference)) {
    const delayedUntil = applyQuietHours(now, preference);
    await prisma.notification.update({
      where: { id: notification.id },
      data: { status: "SCHEDULED", scheduledFor: delayedUntil },
    });
    await enqueueCreatedNotifications(prisma, [notification.id], deps, delayedUntil);
    return { skipped: true as const, reason: "quiet-hours" };
  }

  const claimed = await prisma.notification.updateMany({
    where: {
      id: notification.id,
      status: { in: ["PENDING", "SCHEDULED", "FAILED"] },
    },
    data: { attemptCount: { increment: 1 }, status: "SCHEDULED" },
  });
  if (claimed.count === 0) {
    return { skipped: true as const, reason: "claimed" };
  }

  const providers = getNotificationProviders(deps.providers);
  const provider = providers[notification.channel];
  try {
    const result = await provider.send({
      notificationId: notification.id,
      userId: notification.userId,
      channel: notification.channel,
      title: notification.title,
      body: notification.body,
      subjectType: notification.subjectType,
      subjectId: notification.subjectId,
    });
    if (!result.ok) {
      await prisma.notification.update({
        where: { id: notification.id },
        data: {
          status: "FAILED",
          lastError: sanitizeError(result.error ?? "Delivery failed."),
        },
      });
      if (result.retryable) {
        throw new Error(result.error ?? "Retryable notification delivery failure.");
      }
      return { skipped: false as const, delivered: false };
    }

    const sent = await prisma.notification.updateMany({
      where: { id: notification.id, status: { not: "SENT" } },
      data: { status: "SENT", deliveredAt: now, lastError: null },
    });
    return { skipped: sent.count === 0, delivered: sent.count > 0 };
  } catch (error) {
    await prisma.notification.update({
      where: { id: notification.id },
      data: {
        status: "FAILED",
        lastError: sanitizeError(error instanceof Error ? error.message : "Delivery failed."),
      },
    });
    throw error;
  }
}

export async function sweepDueNotifications(deps: NotificationDeps = {}) {
  const prisma = deps.prisma ?? getRuntimePrisma();
  const now = deps.now ?? new Date();
  await ensureDueReviewReminders(prisma, now);
  const due = await prisma.notification.findMany({
    where: {
      status: { in: ["PENDING", "SCHEDULED", "FAILED"] },
      scheduledFor: { lte: now },
    },
    orderBy: { scheduledFor: "asc" },
    take: 100,
    select: { id: true },
  });

  const results = [];
  for (const row of due) {
    try {
      results.push(await deliverNotification(row.id, deps));
    } catch {
      results.push({ skipped: false as const, delivered: false });
    }
  }
  return { processed: due.length, results };
}

export async function enqueuePendingLearningReviewReminders(
  prisma: PrismaClient,
  userId: string,
  cardId: string,
  deps: NotificationDeps = {},
) {
  const rows = await prisma.notification.findMany({
    where: {
      userId,
      kind: "LEARNING_REVIEW",
      subjectType: "card",
      subjectId: cardId,
      status: { in: ["PENDING", "SCHEDULED"] },
    },
    select: { id: true },
  });
  await enqueueCreatedNotifications(
    prisma,
    rows.map((row) => row.id),
    deps,
  );
}

export async function enqueueCreatedNotifications(
  prisma: PrismaClient,
  notificationIds: string[],
  deps: NotificationDeps = {},
  now = deps.now ?? new Date(),
) {
  if (notificationIds.length === 0) {
    return;
  }
  const rows = await prisma.notification.findMany({
    where: { id: { in: notificationIds } },
    select: { id: true, scheduledFor: true, status: true },
  });
  for (const row of rows) {
    if (row.status === "CANCELLED" || row.status === "SKIPPED" || row.status === "SENT") {
      continue;
    }
    const delayMs = Math.max(0, row.scheduledFor.getTime() - now.getTime());
    try {
      if (deps.enqueue) {
        await deps.enqueue(row.id, delayMs);
      } else {
        await enqueueNotificationDelivery(row.id, delayMs);
      }
    } catch (error) {
      console.warn("[notifications] queue unavailable; delivery will wait for the sweep", error);
    }
  }
}

async function createKindNotifications(
  db: NotificationDb,
  input: {
    userId: string;
    kind: NotificationKind;
    subjectType: string;
    subjectId: string;
    scheduledFor: Date;
    copy: { title: string; body: string };
  },
): Promise<string[]> {
  const preference = await getOrCreateNotificationPreferences(input.userId, db);
  if (!kindEnabled(preference, input.kind)) {
    return [];
  }

  const channels = enabledChannels(preference);
  if (channels.length === 0) {
    return [];
  }

  const scheduledFor = applyQuietHours(input.scheduledFor, preference);
  const startOfDay = new Date(scheduledFor);
  startOfDay.setUTCHours(0, 0, 0, 0);
  const createdToday = await db.notification.count({
    where: { userId: input.userId, createdAt: { gte: startOfDay } },
  });
  if (createdToday >= DAILY_NOTIFICATION_CAP) {
    return [];
  }

  const ids: string[] = [];
  for (const channel of channels) {
    const idempotencyKey = notificationIdempotencyKey({
      userId: input.userId,
      kind: input.kind,
      subjectId: input.subjectId,
      scheduledFor,
      channel,
    });
    const existing = await db.notification.findUnique({ where: { idempotencyKey } });
    if (existing) {
      ids.push(existing.id);
      continue;
    }
    try {
      const created = await db.notification.create({
        data: {
          userId: input.userId,
          kind: input.kind,
          channel,
          subjectType: input.subjectType,
          subjectId: input.subjectId,
          title: input.copy.title,
          body: input.copy.body,
          scheduledFor,
          status: scheduledFor.getTime() > Date.now() ? "SCHEDULED" : "PENDING",
          idempotencyKey,
        },
      });
      ids.push(created.id);
    } catch {
      const raced = await db.notification.findUnique({ where: { idempotencyKey } });
      if (raced) {
        ids.push(raced.id);
      }
    }
  }
  return ids;
}

async function ensureDueReviewReminders(prisma: PrismaClient, now: Date) {
  const due = await listDueReviewSchedulesForReminders(prisma, now);
  for (const row of due) {
    await scheduleLearningReviewReminders(prisma, {
      userId: row.userId,
      cardId: row.cardId,
      scheduledFor: row.nextReviewAt,
    });
  }
}

async function countUserRemindersToday(prisma: PrismaClient, userId: string, now: Date) {
  const startOfDay = new Date(now);
  startOfDay.setUTCHours(0, 0, 0, 0);
  return prisma.notification.count({
    where: { userId, kind: "USER_REMINDER", createdAt: { gte: startOfDay } },
  });
}

function channelEnabled(preference: NotificationPreferenceView, channel: NotificationChannel) {
  if (channel === "IN_APP") {
    return preference.inAppEnabled;
  }
  if (channel === "EMAIL") {
    return preference.emailEnabled;
  }
  return preference.webPushEnabled;
}

function toPublicNotification(row: Notification) {
  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    body: row.body,
    subjectType: row.subjectType,
    subjectId: row.subjectId,
    scheduledFor: row.scheduledFor,
    deliveredAt: row.deliveredAt,
    readAt: row.readAt,
  };
}

function sanitizeError(message: string): string {
  return message.replace(/(api[_-]?key|token|secret|password)=\S+/gi, "$1=[redacted]").slice(0, 300);
}
