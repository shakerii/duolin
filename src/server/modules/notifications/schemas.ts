import { z } from "zod";
import { isClockTime, isValidTimeZone } from "./quiet-hours";

const optionalClock = z
  .string()
  .trim()
  .refine((value) => value === "" || isClockTime(value), "Use HH:mm for quiet hours.")
  .optional()
  .nullable();

export const saveNotificationPreferencesSchema = z
  .object({
    timezone: z
      .string()
      .trim()
      .min(1)
      .refine(isValidTimeZone, "Choose a valid IANA timezone."),
    inAppEnabled: z.boolean(),
    emailEnabled: z.boolean(),
    webPushEnabled: z.boolean(),
    quietHoursStart: optionalClock,
    quietHoursEnd: optionalClock,
    reviewReminders: z.boolean(),
    userReminders: z.boolean(),
    generalNotifications: z.boolean(),
  })
  .superRefine((value, ctx) => {
    const start = value.quietHoursStart?.trim() || "";
    const end = value.quietHoursEnd?.trim() || "";
    if ((start && !end) || (!start && end)) {
      ctx.addIssue({
        code: "custom",
        message: "Set both quiet-hours start and end, or leave both empty.",
        path: ["quietHoursEnd"],
      });
    }
  });

export const listNotificationsSchema = z.object({
  cursor: z.string().min(1).optional(),
  take: z.number().int().min(1).max(100).optional(),
});

export const notificationIdSchema = z.object({
  notificationId: z.string().min(1),
});

export const requestCardReminderSchema = z.object({
  cardId: z.string().min(1),
  remindAt: z.coerce.date().optional(),
});

export type SaveNotificationPreferencesInput = z.infer<typeof saveNotificationPreferencesSchema>;
export type ListNotificationsInput = z.infer<typeof listNotificationsSchema>;
export type RequestCardReminderInput = z.infer<typeof requestCardReminderSchema>;
