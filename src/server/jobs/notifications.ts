import { getQueue, QUEUE_NAMES } from "./queues";

export async function enqueueNotificationDelivery(notificationId: string, delayMs = 0): Promise<void> {
  const queue = getQueue(QUEUE_NAMES.notifications);
  await queue.add(
    "deliver",
    { notificationId },
    {
      jobId: notificationId,
      delay: Math.max(0, delayMs),
      attempts: 3,
      backoff: { type: "exponential", delay: 2000 },
      removeOnComplete: 100,
      removeOnFail: 100,
    },
  );
}

export async function enqueueNotificationSweep(): Promise<void> {
  const queue = getQueue(QUEUE_NAMES.notifications);
  await queue.upsertJobScheduler(
    "notifications-sweep",
    { every: 60_000 },
    {
      name: "sweep",
      data: {},
      opts: {
        removeOnComplete: 20,
        removeOnFail: 20,
      },
    },
  );
}
