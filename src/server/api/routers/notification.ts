import {
  getOrCreateNotificationPreferences,
  saveNotificationPreferences,
} from "@/server/modules/notifications/preferences";
import {
  listNotificationsSchema,
  notificationIdSchema,
  requestCardReminderSchema,
  saveNotificationPreferencesSchema,
} from "@/server/modules/notifications/schemas";
import {
  listInAppNotifications,
  markNotificationRead,
  requestCardReminder,
} from "@/server/modules/notifications/service";
import { withDomainErrors } from "../map-error";
import { createTRPCRouter, protectedProcedure } from "../trpc";

export const notificationRouter = createTRPCRouter({
  preferences: protectedProcedure.query(({ ctx }) =>
    withDomainErrors(() => getOrCreateNotificationPreferences(ctx.userId)),
  ),
  savePreferences: protectedProcedure.input(saveNotificationPreferencesSchema).mutation(({ ctx, input }) =>
    withDomainErrors(() => saveNotificationPreferences(ctx.userId, input)),
  ),
  inbox: protectedProcedure.input(listNotificationsSchema.optional()).query(({ ctx, input }) =>
    withDomainErrors(() => listInAppNotifications(ctx.userId, input ?? {})),
  ),
  markRead: protectedProcedure.input(notificationIdSchema).mutation(({ ctx, input }) =>
    withDomainErrors(() => markNotificationRead(ctx.userId, input.notificationId)),
  ),
  requestReminder: protectedProcedure.input(requestCardReminderSchema).mutation(({ ctx, input }) =>
    withDomainErrors(() => requestCardReminder(ctx.userId, input)),
  ),
});
