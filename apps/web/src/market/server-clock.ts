import { create } from "zustand";
import { demoClockOffset, onDemoChange } from "./demo/demo-options.ts";

type Sample = { roundTrip: number; deviceError: number };

type ServerTimeReading = {
  serverTime: number;
  roundTrip: number;
  receivedAt: number;
};

export const useServerClock = create<{ fastest: Sample | undefined }>()(() => ({
  fastest: undefined,
}));

export function recordServerTime(reading: ServerTimeReading) {
  const fastest = useServerClock.getState().fastest;

  if (fastest !== undefined && fastest.roundTrip <= reading.roundTrip) {
    return;
  }

  useServerClock.setState({
    fastest: {
      roundTrip: reading.roundTrip,
      deviceError: reading.serverTime + reading.roundTrip / 2 - reading.receivedAt,
    },
  });
}

export function useHasServerTime() {
  return useServerClock((clock) => clock.fastest !== undefined);
}

export function serverNow() {
  const deviceError = useServerClock.getState().fastest?.deviceError ?? 0;

  return Date.now() + deviceError + demoClockOffset();
}

export function timeBehindServer(time: number) {
  if (useServerClock.getState().fastest === undefined) {
    return undefined;
  }

  return serverNow() - time;
}

export function watchServerClock(onChange: () => void) {
  const stopReadings = useServerClock.subscribe(onChange);
  const stopDemo = onDemoChange(onChange);

  return () => {
    stopReadings();
    stopDemo();
  };
}
