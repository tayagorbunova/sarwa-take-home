import { symbolSchema } from "@sarwa-take-home/contracts";
import { useSyncExternalStore } from "react";

const STORAGE_KEY = "watchlist";

const storedSymbolsSchema = symbolSchema.array();

const NO_SYMBOLS: ReadonlySet<string> = new Set();

const listeners = new Set<() => void>();

let shown = { stored: null as string | null, symbols: NO_SYMBOLS };

function storedText() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function parseSymbols(stored: string | null): ReadonlySet<string> {
  try {
    const parsed = storedSymbolsSchema.safeParse(JSON.parse(stored ?? "[]"));

    return parsed.success ? new Set(parsed.data) : NO_SYMBOLS;
  } catch {
    return NO_SYMBOLS;
  }
}

function readSymbols() {
  const stored = storedText();

  if (stored !== shown.stored) {
    shown = { stored, symbols: parseSymbols(stored) };
  }

  return shown.symbols;
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);

  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

function save(change: (symbols: Set<string>) => void) {
  const symbols = new Set(readSymbols());

  change(symbols);
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...symbols]));

  for (const listener of listeners) {
    listener();
  }
}

export function star(symbol: string) {
  save((symbols) => symbols.add(symbol));
}

export function unstar(symbol: string) {
  save((symbols) => symbols.delete(symbol));
}

export function useWatchlist() {
  return useSyncExternalStore(subscribe, readSymbols);
}
