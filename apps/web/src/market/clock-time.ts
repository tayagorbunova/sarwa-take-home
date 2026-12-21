import { INTL_LOCALE } from "@/shared/intl-locale.ts";

export const NEW_YORK = "America/New_York";

const WALL_CLOCK: Intl.DateTimeFormatOptions = {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "numeric",
  minute: "2-digit",
};

const CLOCK: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit" };

const NEW_YORK_DATE = new Intl.DateTimeFormat("en-US", {
  timeZone: NEW_YORK,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const WEEKDAY = new Intl.DateTimeFormat(INTL_LOCALE, { weekday: "long", timeZone: "UTC" });

function format(timeZone: string | undefined, time: number, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(INTL_LOCALE, { ...options, timeZone }).format(time);
}

export function sharesNewYorkClock(timeZone: string | undefined, time: number) {
  return format(timeZone, time, WALL_CLOCK) === format(NEW_YORK, time, WALL_CLOCK);
}

export function newYorkDate(time: number) {
  const parts = Object.fromEntries(
    NEW_YORK_DATE.formatToParts(time).map((part) => [part.type, part.value]),
  );

  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function weekdayName(date: string) {
  return WEEKDAY.format(new Date(`${date}T12:00Z`));
}

export function clockTime(timeZone: string | undefined, time: number) {
  return format(timeZone, time, CLOCK);
}
