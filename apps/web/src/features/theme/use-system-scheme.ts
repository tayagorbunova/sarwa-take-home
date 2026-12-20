import { useSyncExternalStore } from "react";
import type { Scheme } from "./theme-choice.ts";

const DARK_QUERY = "(prefers-color-scheme: dark)";

function subscribeToSystemScheme(onChange: () => void) {
  const query = window.matchMedia(DARK_QUERY);

  query.addEventListener("change", onChange);

  return () => query.removeEventListener("change", onChange);
}

function readSystemScheme(): Scheme {
  return window.matchMedia(DARK_QUERY).matches ? "dark" : "light";
}

export function useSystemScheme() {
  return useSyncExternalStore(subscribeToSystemScheme, readSystemScheme);
}
