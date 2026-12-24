import { Queue } from "bullmq";
import { getQueueConnection } from "./connection";

export const QUEUE_NAMES = {
  contentGeneration: "content-generation",
  evaluation: "evaluation",
  audioProcessing: "audio-processing",
  notifications: "notifications",
  learnerState: "learner-state",
} as const;

export type QueueName = (typeof QUEUE_NAMES)[keyof typeof QUEUE_NAMES];

const queues = new Map<QueueName, Queue>();

export function getQueue(name: QueueName): Queue {
  const existing = queues.get(name);
  if (existing) {
    return existing;
  }

  const queue = new Queue(name, { connection: getQueueConnection() });
  queues.set(name, queue);
  return queue;
}
