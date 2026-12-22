import { useSyncExternalStore } from "react";
import { roundedClock } from "./rounded-clock.ts";

const SECOND_CLOCK = roundedClock({ step: 1000, checkEvery: 250 });

export function useCurrentSecond() {
  return useSyncExternalStore(SECOND_CLOCK.watch, SECOND_CLOCK.read);
}
