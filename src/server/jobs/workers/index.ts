import "dotenv/config";

import { Worker } from "bullmq";
import { getRuntimePrisma } from "@/server/db/runtime-client";
import { processContentGenerationJob } from "@/server/modules/content/generation";
import { deliverNotification, sweepDueNotifications } from "@/server/modules/notifications/service";
import { enqueueNotificationSweep } from "../notifications";
import { getQueueConnection } from "../queues/connection";
import { QUEUE_NAMES } from "../queues";

async function main() {
  const connection = getQueueConnection();
  const prisma = getRuntimePrisma();

  const workers = Object.values(QUEUE_NAMES).map(
    (name) =>
      new Worker(
        name,
        async (job) => {
          if (name === QUEUE_NAMES.contentGeneration) {
            const jobId = typeof job.data?.jobId === "string" ? job.data.jobId : null;
            if (!jobId) {
              throw new Error("content-generation job is missing jobId");
            }
            await processContentGenerationJob(jobId, { prisma });
            return { ok: true, queue: name, jobId };
          }

          if (name === QUEUE_NAMES.notifications) {
            if (job.name === "sweep") {
              const result = await sweepDueNotifications({ prisma });
              return { ok: true, queue: name, processed: result.processed };
            }
            const notificationId =
              typeof job.data?.notificationId === "string" ? job.data.notificationId : null;
            if (!notificationId) {
              throw new Error("notifications job is missing notificationId");
            }
            await deliverNotification(notificationId, { prisma });
            return { ok: true, queue: name, notificationId };
          }

          console.log(`[worker] received ${name} job ${job.id ?? "unknown"}`);
          return { ok: true, queue: name };
        },
        { connection },
      ),
  );

  for (const worker of workers) {
    worker.on("failed", (job, error) => {
      console.error(`[worker] ${worker.name} job ${job?.id ?? "unknown"} failed`, error);
    });
  }

  try {
    await enqueueNotificationSweep();
  } catch (error) {
    console.warn("[worker] could not register notification sweep", error);
  }

  console.log(`[worker] listening on ${workers.length} queues`);
}

main().catch((error: unknown) => {
  console.error("[worker] failed to start", error);
  process.exit(1);
});
