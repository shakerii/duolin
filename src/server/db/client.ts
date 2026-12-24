import "server-only";

import { getRuntimePrisma } from "@/server/db/runtime-client";

export function getPrisma() {
  return getRuntimePrisma();
}
