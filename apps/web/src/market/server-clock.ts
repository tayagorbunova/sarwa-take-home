import { createStore } from "zustand/vanilla";
import { demoClockOffset, onDemoChange } from "./demo/demo-options.ts";

type Sample = { roundTrip: number; deviceError: number };

type ServerTimeReading = {
  serverTime: number;
  roundTrip: number;
  receivedAt: number;
};

export const serverClock = createStore<{ fastest: Sample | undefined }>()(() => ({
  fastest: undefined,
}));

export function recordServerTime(reading: ServerTimeReading) {
  const fastest = serverClock.getState().fastest;

  if (fastest !== undefined && fastest.roundTrip <= reading.roundTrip) {
    return;
  }

  serverClock.setState({
    fastest: {
      roundTrip: reading.roundTrip,
      deviceError: reading.serverTime + reading.roundTrip / 2 - reading.receivedAt,
    },
  });
}

export function serverNow() {
  const deviceError = serverClock.getState().fastest?.deviceError ?? 0;

  return Date.now() + deviceError + demoClockOffset();
}

export function timeBehindServer(time: number) {
  if (serverClock.getState().fastest === undefined) {
    return undefined;
  }

  return serverNow() - time;
}

export function watchServerClock(onChange: () => void) {
  const stopReadings = serverClock.subscribe(onChange);
  const stopDemo = onDemoChange(onChange);

  return () => {
    stopReadings();
    stopDemo();
  };
}
