export const NOTIFICATION_TEMPLATE_VERSION = "notification.templates.v1";

export function reviewDueTemplate() {
  return {
    title: "A review is ready",
    body: "A card you practiced is due for another retrieval. Open Learn to continue.",
  };
}

export function userReminderTemplate() {
  return {
    title: "Practice reminder",
    body: "You asked to be reminded about a card. Open Learn when you are ready.",
  };
}
