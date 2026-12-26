# Notifications skill

Practical rules for reminders, preferences, and delivery.

## When to use

Read this before scheduling reviews, sending reminders, or adding a notification channel.

## Distinguish three schedules

1. Learning review schedule (SRS)
2. User-requested reminders
3. General learning notifications

A due review is not automatically an email. Delivery depends on preferences and channel rules.

## Provider abstraction

Business logic calls a central notification service.

```ts
interface NotificationProvider {
  send(notification: NotificationRequest): Promise<NotificationResult>;
}
```

Channels:

- in-app
- email
- web push

Routers and learning modules do not import vendor email/push SDKs.

## Preferences

Respect:

- user timezone
- channel opt-in/opt-out
- quiet hours
- reminder types
- locale for templates

If quiet hours apply, delay delivery. Do not drop silently unless the user opted out.

## Scheduling and jobs

Use BullMQ for asynchronous delivery.

- Learning module or reminder API creates a notification intent
- Scheduler enqueues delivery at the allowed time
- Worker sends through the provider
- Persist delivery status

Jobs must be idempotent. A reminder must not create duplicate notifications.

Use an idempotency key such as:

`userId:type:subjectId:scheduledFor`

## Templates

- Templates are versioned
- Keep copy separate from provider adapters
- Do not include sensitive evaluation dumps in email by default

## Retry handling

- Retry transient provider failures with backoff
- Mark permanent failures
- Do not retry after user opt-out
- Store last error metadata without secrets

## Abuse protection

- Rate-limit reminder creation
- Cap notifications per user per day
- Authenticate all preference changes

Phase 10 notes:

- Preferences, quiet hours, and delivery live in `src/server/modules/notifications/`.
- In-app delivery is persisted. Email and web push currently use log adapters until a live vendor is chosen.
- Idempotency keys use `userId:kind:subjectId:scheduledFor:channel`.
- Quiet hours delay delivery. Opt-outs skip the reminder.
- `pnpm worker` delivers queued notifications and runs a one-minute sweep.

## Checklist

- [ ] Preferences and quiet hours checked
- [ ] Idempotency key stored
- [ ] Delivery status persisted
- [ ] Worker path used, not inline vendor calls from UI requests
- [ ] Duplicate send prevented on retry
