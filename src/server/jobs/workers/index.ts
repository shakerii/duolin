import "dotenv/config";

import { Worker } from "bullmq";
import { getQueueConnection } from "../queues/connection";
import { QUEUE_NAMES } from "../queues";

async function main() {
  const connection = getQueueConnection();

  const workers = Object.values(QUEUE_NAMES).map(
    (name) =>
      new Worker(
        name,
        async (job) => {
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

  console.log(`[worker] listening on ${workers.length} queues`);
}

main().catch((error: unknown) => {
  console.error("[worker] failed to start", error);
  process.exit(1);
});
