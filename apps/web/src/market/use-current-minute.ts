import { useSyncExternalStore } from "react";
import { roundedClock } from "./rounded-clock.ts";

const MINUTE_CLOCK = roundedClock({ step: 60_000, checkEvery: 1000 });

export function useCurrentMinute() {
  return useSyncExternalStore(MINUTE_CLOCK.watch, MINUTE_CLOCK.read);
}
