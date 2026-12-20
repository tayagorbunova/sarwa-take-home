import { createContext, use } from "react";
import type { Connection } from "./connection-store.ts";

export const FILLS = ["soft", "inverse"] as const;

export type Fill = (typeof FILLS)[number];

export const TOAST_PLACES = ["bottom centre", "bottom end", "top end"] as const;

export type ToastPlace = (typeof TOAST_PLACES)[number];

export const TEXT_SIZES = ["body medium", "body small"] as const;

export type TextSize = (typeof TEXT_SIZES)[number];

export const RECONNECTING_TEXTS = [
  "Connection lost. Retrying in 15 sec",
  "Reconnecting in 15 sec",
] as const;

export type ReconnectingText = (typeof RECONNECTING_TEXTS)[number];

export const AS_OF_TEXTS = [
  "Prices as of 2:05 PM ET",
  "Prices as of 2:05:13 PM ET",
  "As of 2:05:13 PM ET",
  "As of 2:05 PM ET",
] as const;

export type AsOfText = (typeof AS_OF_TEXTS)[number];

export type ToastLook = {
  fill: Fill;
  place: ToastPlace;
  width: number;
  iconGap: number;
  textSize: TextSize;
  reconnectingText: ReconnectingText;
  asOfText: AsOfText;
};

export type ConnectionLook = {
  toast: ToastLook;
  greysFrozenPrices: boolean;
};

export const GreysFrozenPricesContext = createContext(false);

export function useGreysFrozenPrices() {
  return use(GreysFrozenPricesContext);
}

export function isDown(connection: Connection) {
  return connection.kind === "reconnecting" || connection.kind === "offline";
}

export function showsFrozen(connection: Connection, greysFrozenPrices: boolean) {
  return greysFrozenPrices && isDown(connection) && connection.isLoaded;
}
