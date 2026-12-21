import { useSyncExternalStore } from "react";
import { useDemoSettings } from "@/market/demo-settings.ts";
import { serverNow } from "@/market/server-clock.ts";

const SECOND_MS = 1000;

const MINUTE_MS = 60_000;

function currentMinute() {
  const now = serverNow();

  return now - (now % MINUTE_MS);
}

function watchClock(onChange: () => void) {
  const timer = setInterval(onChange, SECOND_MS);
  const stopFollowingDemo = useDemoSettings.subscribe(onChange);

  return () => {
    clearInterval(timer);
    stopFollowingDemo();
  };
}

export function useCurrentMinute() {
  return useSyncExternalStore(watchClock, currentMinute);
}
