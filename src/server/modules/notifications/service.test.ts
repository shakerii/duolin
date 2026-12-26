import "dotenv/config";

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createPrismaClient } from "@/server/db/create-prisma-client";
import { saveNotificationPreferences } from "./preferences";
import { deliverNotification, scheduleLearningReviewReminders } from "./service";
import type { NotificationProvider } from "./types";

const databaseUrl = process.env.DATABASE_URL;
const describeIfDb = databaseUrl ? describe : describe.skip;

describeIfDb("notification delivery service", () => {
  const prisma = createPrismaClient(databaseUrl);
  const userId = `notify-test-${Date.now()}`;
  const sends: string[] = [];
  const inAppProvider: NotificationProvider = {
    channel: "IN_APP",
    id: "test-in-app",
    async send(notification) {
      sends.push(notification.notificationId);
      return { ok: true, provider: "test-in-app", retryable: false };
    },
  };

  beforeAll(async () => {
    await prisma.user.create({
      data: {
        id: userId,
        name: "Notify User",
        email: `${userId}@example.com`,
        emailVerified: false,
      },
    });
    await prisma.learnerProfile.create({ data: { userId, timezone: "UTC" } });
    await saveNotificationPreferences(userId, {
      timezone: "UTC",
      inAppEnabled: true,
      emailEnabled: false,
      webPushEnabled: false,
      quietHoursStart: null,
      quietHoursEnd: null,
      reviewReminders: true,
      userReminders: true,
      generalNotifications: true,
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { id: userId } });
    await prisma.$disconnect();
  });

  it("does not create duplicate reminders for the same review instant", async () => {
    const scheduledFor = new Date("2026-12-26T18:00:00.000Z");
    const first = await scheduleLearningReviewReminders(prisma, {
      userId,
      cardId: "card-review-1",
      scheduledFor,
    });
    const second = await scheduleLearningReviewReminders(prisma, {
      userId,
      cardId: "card-review-1",
      scheduledFor,
    });
    expect(first).toHaveLength(1);
    expect(second).toEqual(first);
    const count = await prisma.notification.count({
      where: { userId, subjectId: "card-review-1" },
    });
    expect(count).toBe(1);
  });

  it("delivers a due reminder once even if the worker retries", async () => {
    const scheduledFor = new Date(Date.now() - 1000);
    const [notificationId] = await scheduleLearningReviewReminders(prisma, {
      userId,
      cardId: "card-review-2",
      scheduledFor,
    });
    expect(notificationId).toBeTruthy();

    const first = await deliverNotification(notificationId!, {
      prisma,
      providers: { IN_APP: inAppProvider },
      enqueue: async () => undefined,
    });
    const second = await deliverNotification(notificationId!, {
      prisma,
      providers: { IN_APP: inAppProvider },
      enqueue: async () => undefined,
    });

    expect(first.delivered).toBe(true);
    expect(second.skipped).toBe(true);
    expect(sends).toEqual([notificationId]);
    const stored = await prisma.notification.findUniqueOrThrow({ where: { id: notificationId } });
    expect(stored.status).toBe("SENT");
    expect(stored.attemptCount).toBe(1);
  });

  it("skips delivery after the learner opts out of review reminders", async () => {
    await saveNotificationPreferences(
      userId,
      {
        timezone: "UTC",
        inAppEnabled: true,
        emailEnabled: false,
        webPushEnabled: false,
        quietHoursStart: null,
        quietHoursEnd: null,
        reviewReminders: false,
        userReminders: true,
        generalNotifications: true,
      },
      prisma,
    );
    const [notificationId] = await prisma.notification
      .create({
        data: {
          userId,
          kind: "LEARNING_REVIEW",
          channel: "IN_APP",
          subjectType: "card",
          subjectId: "card-review-3",
          title: "A review is ready",
          body: "A card you practiced is due for another retrieval. Open Learn to continue.",
          scheduledFor: new Date(Date.now() - 1000),
          status: "PENDING",
          idempotencyKey: `${userId}:LEARNING_REVIEW:card-review-3:opt-out:IN_APP`,
        },
      })
      .then((row) => [row.id]);

    const result = await deliverNotification(notificationId, {
      prisma,
      providers: { IN_APP: inAppProvider },
      enqueue: async () => undefined,
    });
    expect(result.skipped).toBe(true);
    const stored = await prisma.notification.findUniqueOrThrow({ where: { id: notificationId } });
    expect(stored.status).toBe("SKIPPED");
  });
});
