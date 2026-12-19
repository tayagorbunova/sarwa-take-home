import { useSyncExternalStore } from "react";
import { readThemeChoice, subscribeToThemeChoice } from "./theme-choice.ts";

export function useThemeChoice() {
  return useSyncExternalStore(subscribeToThemeChoice, readThemeChoice);
}
