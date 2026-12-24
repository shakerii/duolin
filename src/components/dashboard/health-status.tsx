"use client";

import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { useTRPC } from "@/trpc/client";

export function HealthStatus() {
  const trpc = useTRPC();
  const healthQuery = useQuery(trpc.health.status.queryOptions());

  if (healthQuery.status === "pending") {
    return <p className="text-sm text-muted-foreground">Checking local services…</p>;
  }

  if (healthQuery.status === "error") {
    return <p className="text-sm text-amber-700 dark:text-amber-300">Health check failed: {healthQuery.error.message}</p>;
  }

  const health = healthQuery.data;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium">System status</span>
        <Badge tone={health.status === "ok" ? "success" : "warning"}>{health.status}</Badge>
      </div>
      <dl className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-3">
        <div>
          <dt className="font-medium text-foreground">Database</dt>
          <dd>{health.checks.database}</dd>
        </div>
        <div>
          <dt className="font-medium text-foreground">Redis</dt>
          <dd>{health.checks.redis}</dd>
        </div>
        <div>
          <dt className="font-medium text-foreground">AI provider</dt>
          <dd>{health.checks.aiProvider}</dd>
        </div>
      </dl>
    </div>
  );
}
