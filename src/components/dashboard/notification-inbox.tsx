"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useTRPC } from "@/trpc/client";

export function NotificationInbox() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const inboxQuery = useQuery(trpc.notification.inbox.queryOptions({ take: 5 }));
  const markRead = useMutation(
    trpc.notification.markRead.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries(trpc.notification.inbox.queryFilter());
      },
    }),
  );

  if (inboxQuery.isLoading) {
    return <p className="text-sm text-muted-foreground">Loading notifications…</p>;
  }
  if (inboxQuery.error || !inboxQuery.data) {
    return <p className="text-sm text-amber-700 dark:text-amber-300">Could not load notifications.</p>;
  }
  if (inboxQuery.data.items.length === 0) {
    return <p className="text-sm text-muted-foreground">No in-app notifications yet.</p>;
  }

  return (
    <ul className="space-y-3">
      {inboxQuery.data.items.map((item) => (
        <li key={item.id} className="text-sm">
          <p className="font-medium">{item.title}</p>
          <p className="text-muted-foreground">{item.body}</p>
          {!item.readAt ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="mt-1 px-0"
              disabled={markRead.isPending}
              onClick={() => markRead.mutate({ notificationId: item.id })}
            >
              Mark as read
            </Button>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
