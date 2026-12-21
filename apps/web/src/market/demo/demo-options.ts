import { API_PREFIX } from "@sarwa-take-home/contracts";
import { type DemoSettings, useDemoSettings } from "./demo-settings.ts";

type DemoChange =
  { kind: "clock-moved"; choice: DemoSettings["choice"] } | { kind: "options-changed" };

function optionsDiffer(next: DemoSettings, previous: DemoSettings) {
  return (
    next.clockOffset !== previous.clockOffset ||
    next.slowNetwork !== previous.slowNetwork ||
    next.dropConnection !== previous.dropConnection
  );
}

export function demoRequest(path: string, params: Readonly<Record<string, string>> = {}) {
  const settings = useDemoSettings.getState();
  const query = new URLSearchParams({
    ...params,
    clockOffset: String(settings.clockOffset),
    slowNetwork: String(settings.slowNetwork),
    dropConnection: String(settings.dropConnection),
  });

  return { address: `${API_PREFIX}${path}?${query}`, clockOffset: settings.clockOffset };
}

export function demoClockOffset() {
  return useDemoSettings.getState().clockOffset;
}

export function currentDemoChoice() {
  return useDemoSettings.getState().choice;
}

export function useDemoChoice() {
  return useDemoSettings((settings) => settings.choice);
}

export function onDemoChange(listener: (change: DemoChange) => void) {
  return useDemoSettings.subscribe((next, previous) => {
    if (next.choice !== previous.choice) {
      listener({ kind: "clock-moved", choice: next.choice });
    } else if (optionsDiffer(next, previous)) {
      listener({ kind: "options-changed" });
    }
  });
}
