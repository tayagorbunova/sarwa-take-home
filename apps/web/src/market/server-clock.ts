import { useDemoSettings } from "./demo-settings.ts";

type Sample = { roundTrip: number; deviceError: number };

type ServerTimeReading = {
  serverTime: number;
  roundTrip: number;
  receivedAt: number;
};

let fastest: Sample | undefined;

export function recordServerTime(reading: ServerTimeReading) {
  if (fastest !== undefined && fastest.roundTrip <= reading.roundTrip) {
    return;
  }

  fastest = {
    roundTrip: reading.roundTrip,
    deviceError: reading.serverTime + reading.roundTrip / 2 - reading.receivedAt,
  };
}

export function serverNow() {
  return Date.now() + (fastest?.deviceError ?? 0) + useDemoSettings.getState().clockOffset;
}
