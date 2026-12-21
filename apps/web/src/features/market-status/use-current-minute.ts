import { useSyncExternalStore } from "react";
import { serverNow, watchServerClock } from "@/market/server-clock.ts";

const SECOND_MS = 1000;

const MINUTE_MS = 60_000;

function currentMinute() {
  const now = serverNow();

  return now - (now % MINUTE_MS);
}

function watchClock(onChange: () => void) {
  const timer = setInterval(onChange, SECOND_MS);
  const stopWatching = watchServerClock(onChange);

  return () => {
    clearInterval(timer);
    stopWatching();
  };
}

export function useCurrentMinute() {
  return useSyncExternalStore(watchClock, currentMinute);
}
