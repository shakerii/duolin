import { getQueue, QUEUE_NAMES } from "./queues";

export async function enqueueContentGenerationJob(jobId: string): Promise<void> {
  const queue = getQueue(QUEUE_NAMES.contentGeneration);
  await queue.add(
    "generate-cards",
    { jobId },
    {
      jobId,
      attempts: 3,
      backoff: { type: "exponential", delay: 2000 },
      removeOnComplete: 100,
      removeOnFail: 100,
    },
  );
}
