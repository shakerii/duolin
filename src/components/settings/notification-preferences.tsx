"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTRPC } from "@/trpc/client";

const COMMON_TIMEZONES = [
  "UTC",
  "Asia/Tehran",
  "Europe/London",
  "Europe/Berlin",
  "America/New_York",
  "America/Los_Angeles",
  "Asia/Dubai",
  "Asia/Tokyo",
];

type PreferenceValues = {
  timezone: string;
  inAppEnabled: boolean;
  emailEnabled: boolean;
  webPushEnabled: boolean;
  quietHoursStart: string | null;
  quietHoursEnd: string | null;
  reviewReminders: boolean;
  userReminders: boolean;
  generalNotifications: boolean;
};

export function NotificationPreferencesForm() {
  const trpc = useTRPC();
  const preferencesQuery = useQuery(trpc.notification.preferences.queryOptions());
  const [saved, setSaved] = useState(false);

  if (preferencesQuery.isLoading) {
    return <p className="text-sm text-muted-foreground">Loading reminder settings…</p>;
  }
  if (preferencesQuery.error || !preferencesQuery.data) {
    return <p className="text-sm text-amber-700 dark:text-amber-300">Could not load reminder settings.</p>;
  }

  return (
    <div className="space-y-3">
      <NotificationPreferencesFields
        initial={preferencesQuery.data}
        onSaved={() => setSaved(true)}
        onEdit={() => setSaved(false)}
      />
      {saved ? <p className="text-sm text-muted-foreground">Reminder settings saved.</p> : null}
    </div>
  );
}

function NotificationPreferencesFields({
  initial,
  onSaved,
  onEdit,
}: {
  initial: PreferenceValues;
  onSaved: () => void;
  onEdit: () => void;
}) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const [timezone, setTimezone] = useState(initial.timezone);
  const [inAppEnabled, setInAppEnabled] = useState(initial.inAppEnabled);
  const [emailEnabled, setEmailEnabled] = useState(initial.emailEnabled);
  const [webPushEnabled, setWebPushEnabled] = useState(initial.webPushEnabled);
  const [quietHoursStart, setQuietHoursStart] = useState(initial.quietHoursStart ?? "");
  const [quietHoursEnd, setQuietHoursEnd] = useState(initial.quietHoursEnd ?? "");
  const [reviewReminders, setReviewReminders] = useState(initial.reviewReminders);
  const [userReminders, setUserReminders] = useState(initial.userReminders);
  const [generalNotifications, setGeneralNotifications] = useState(initial.generalNotifications);

  const saveMutation = useMutation(
    trpc.notification.savePreferences.mutationOptions({
      onSuccess: async () => {
        onSaved();
        await queryClient.invalidateQueries(trpc.notification.preferences.queryFilter());
      },
    }),
  );

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        onEdit();
        saveMutation.mutate({
          timezone,
          inAppEnabled,
          emailEnabled,
          webPushEnabled,
          quietHoursStart,
          quietHoursEnd,
          reviewReminders,
          userReminders,
          generalNotifications,
        });
      }}
    >
      <div className="space-y-2">
        <Label htmlFor="timezone">Timezone</Label>
        <Input
          id="timezone"
          list="timezone-options"
          value={timezone}
          onChange={(event) => setTimezone(event.target.value)}
        />
        <datalist id="timezone-options">
          {COMMON_TIMEZONES.map((zone) => (
            <option key={zone} value={zone} />
          ))}
        </datalist>
      </div>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Channels</legend>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={inAppEnabled} onChange={(event) => setInAppEnabled(event.target.checked)} />
          In-app
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={emailEnabled} onChange={(event) => setEmailEnabled(event.target.checked)} />
          Email
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={webPushEnabled}
            onChange={(event) => setWebPushEnabled(event.target.checked)}
          />
          Web push
        </label>
        <p className="text-sm text-muted-foreground">
          Email and web push currently use local log adapters. A due review is not sent unless the channel is enabled.
        </p>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="quiet-start">Quiet hours start</Label>
          <Input
            id="quiet-start"
            placeholder="22:00"
            value={quietHoursStart}
            onChange={(event) => setQuietHoursStart(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="quiet-end">Quiet hours end</Label>
          <Input
            id="quiet-end"
            placeholder="07:00"
            value={quietHoursEnd}
            onChange={(event) => setQuietHoursEnd(event.target.value)}
          />
        </div>
      </div>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Reminder types</legend>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={reviewReminders}
            onChange={(event) => setReviewReminders(event.target.checked)}
          />
          Learning reviews
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={userReminders} onChange={(event) => setUserReminders(event.target.checked)} />
          Reminders I request
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={generalNotifications}
            onChange={(event) => setGeneralNotifications(event.target.checked)}
          />
          General learning notifications
        </label>
      </fieldset>
      <Button type="submit" disabled={saveMutation.isPending}>
        {saveMutation.isPending ? "Saving…" : "Save reminder settings"}
      </Button>
      {saveMutation.error ? (
        <p className="text-sm text-amber-700 dark:text-amber-300">{saveMutation.error.message}</p>
      ) : null}
    </form>
  );
}
