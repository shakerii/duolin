const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export function isValidTimeZone(timeZone: string): boolean {
  try {
    Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

export function isClockTime(value: string): boolean {
  return TIME_PATTERN.test(value);
}

export function parseClockMinutes(value: string): number {
  const [hours, minutes] = value.split(":").map(Number);
  return (hours ?? 0) * 60 + (minutes ?? 0);
}

export function applyQuietHours(
  scheduledFor: Date,
  input: {
    timezone: string;
    quietHoursStart?: string | null;
    quietHoursEnd?: string | null;
  },
): Date {
  const start = input.quietHoursStart?.trim() || null;
  const end = input.quietHoursEnd?.trim() || null;
  if (!start || !end || start === end || !isClockTime(start) || !isClockTime(end)) {
    return scheduledFor;
  }

  const timeZone = isValidTimeZone(input.timezone) ? input.timezone : "UTC";
  const zoned = zonedParts(scheduledFor, timeZone);
  if (!isWithinQuietHours(zoned.minutes, parseClockMinutes(start), parseClockMinutes(end))) {
    return scheduledFor;
  }

  const endMinutes = parseClockMinutes(end);
  const startMinutes = parseClockMinutes(start);
  const overnight = startMinutes > endMinutes;
  const endDateKey =
    overnight && zoned.minutes >= startMinutes ? addDaysToDateKey(zoned.dateKey, 1) : zoned.dateKey;
  return zonedWallTimeToUtc(endDateKey, end, timeZone);
}

export function isCurrentlyQuietHours(
  now: Date,
  input: {
    timezone: string;
    quietHoursStart?: string | null;
    quietHoursEnd?: string | null;
  },
): boolean {
  return applyQuietHours(now, input).getTime() !== now.getTime();
}

function isWithinQuietHours(minutes: number, start: number, end: number): boolean {
  if (start < end) {
    return minutes >= start && minutes < end;
  }
  return minutes >= start || minutes < end;
}

function zonedParts(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const read = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "00";
  return {
    dateKey: `${read("year")}-${read("month")}-${read("day")}`,
    minutes: Number(read("hour")) * 60 + Number(read("minute")),
  };
}

function addDaysToDateKey(dateKey: string, days: number): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  const shifted = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, (day ?? 1) + days));
  return shifted.toISOString().slice(0, 10);
}

function zonedWallTimeToUtc(dateKey: string, clock: string, timeZone: string): Date {
  const [year, month, day] = dateKey.split("-").map(Number);
  const [hours, minutes] = clock.split(":").map(Number);
  let utc = Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1, hours ?? 0, minutes ?? 0);

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const zoned = zonedParts(new Date(utc), timeZone);
    const desiredMinutes = (hours ?? 0) * 60 + (minutes ?? 0);
    const dayDelta = dateKeyDiffDays(zoned.dateKey, dateKey);
    const minuteDelta = desiredMinutes - zoned.minutes;
    if (dayDelta === 0 && minuteDelta === 0) {
      return new Date(utc);
    }
    utc += dayDelta * 24 * 60 * 60 * 1000 + minuteDelta * 60 * 1000;
  }

  return new Date(utc);
}

function dateKeyDiffDays(actual: string, desired: string): number {
  const actualUtc = Date.parse(`${actual}T00:00:00.000Z`);
  const desiredUtc = Date.parse(`${desired}T00:00:00.000Z`);
  return Math.round((desiredUtc - actualUtc) / (24 * 60 * 60 * 1000));
}
