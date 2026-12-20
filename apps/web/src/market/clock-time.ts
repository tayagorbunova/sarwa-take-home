export const NEW_YORK = "America/New_York";

const WALL_CLOCK: Intl.DateTimeFormatOptions = {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "numeric",
  minute: "2-digit",
};

const CLOCK: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit" };

function format(timeZone: string | undefined, time: number, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-US", { ...options, timeZone }).format(time);
}

export function sharesNewYorkClock(timeZone: string | undefined, time: number) {
  return format(timeZone, time, WALL_CLOCK) === format(NEW_YORK, time, WALL_CLOCK);
}

export function clockTime(timeZone: string | undefined, time: number) {
  return format(timeZone, time, CLOCK);
}
