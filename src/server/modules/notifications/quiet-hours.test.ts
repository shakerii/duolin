import { describe, expect, it } from "vitest";
import { applyQuietHours } from "./quiet-hours";

describe("quiet hours", () => {
  it("leaves a daytime schedule unchanged", () => {
    const scheduled = new Date("2026-12-26T15:00:00.000Z");
    const adjusted = applyQuietHours(scheduled, {
      timezone: "UTC",
      quietHoursStart: "22:00",
      quietHoursEnd: "07:00",
    });
    expect(adjusted.toISOString()).toBe(scheduled.toISOString());
  });

  it("delays an overnight quiet-hours reminder until morning", () => {
    const scheduled = new Date("2026-12-26T23:30:00.000Z");
    const adjusted = applyQuietHours(scheduled, {
      timezone: "UTC",
      quietHoursStart: "22:00",
      quietHoursEnd: "07:00",
    });
    expect(adjusted.toISOString()).toBe("2026-12-27T07:00:00.000Z");
  });

  it("delays an early-morning quiet-hours reminder until the quiet-hours end", () => {
    const scheduled = new Date("2026-12-26T06:15:00.000Z");
    const adjusted = applyQuietHours(scheduled, {
      timezone: "UTC",
      quietHoursStart: "22:00",
      quietHoursEnd: "07:00",
    });
    expect(adjusted.toISOString()).toBe("2026-12-26T07:00:00.000Z");
  });

  it("respects the learner timezone", () => {
    const scheduled = new Date("2026-12-27T04:30:00.000Z");
    const adjusted = applyQuietHours(scheduled, {
      timezone: "America/New_York",
      quietHoursStart: "22:00",
      quietHoursEnd: "07:00",
    });
    expect(adjusted.toISOString()).toBe("2026-12-27T12:00:00.000Z");
  });
});
