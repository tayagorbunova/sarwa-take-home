import { type DemoSettings, useDemoSettings } from "./demo-settings.ts";

type DemoChange =
  { kind: "clock-moved"; clockVersion: DemoSettings["clockVersion"] } | { kind: "options-changed" };

function optionsDiffer(next: DemoSettings, previous: DemoSettings) {
  return (
    next.clockOffset !== previous.clockOffset ||
    next.slowNetwork !== previous.slowNetwork ||
    next.dropConnection !== previous.dropConnection
  );
}

export function demoParams() {
  const settings = useDemoSettings.getState();

  return {
    clockOffset: String(settings.clockOffset),
    slowNetwork: String(settings.slowNetwork),
    dropConnection: String(settings.dropConnection),
  };
}

export function demoClockOffset() {
  return useDemoSettings.getState().clockOffset;
}

export function currentClockVersion() {
  return useDemoSettings.getState().clockVersion;
}

export function useClockVersion() {
  return useDemoSettings((settings) => settings.clockVersion);
}

export function onDemoChange(listener: (change: DemoChange) => void) {
  return useDemoSettings.subscribe((next, previous) => {
    if (next.clockVersion !== previous.clockVersion) {
      listener({ kind: "clock-moved", clockVersion: next.clockVersion });
    } else if (optionsDiffer(next, previous)) {
      listener({ kind: "options-changed" });
    }
  });
}
