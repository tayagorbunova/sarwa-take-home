/* oxlint-disable typescript/require-await -- async like a server's functions, so a failed write rejects instead of throwing, and a server later changes only this file */
import { symbolSchema } from "@sarwa-take-home/contracts";

const STORAGE_KEY = "watchlist";

const storedSymbolsSchema = symbolSchema.array();

function parseStored(stored: string): unknown {
  try {
    return JSON.parse(stored);
  } catch {
    return null;
  }
}

function readSymbols() {
  const parsed = storedSymbolsSchema.safeParse(
    parseStored(localStorage.getItem(STORAGE_KEY) ?? "[]"),
  );

  return new Set(parsed.success ? parsed.data : []);
}

function writeSymbols(symbols: ReadonlySet<string>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...symbols]));
}

export async function fetchWatchlist(): Promise<ReadonlySet<string>> {
  return readSymbols();
}

export async function addToWatchlist(symbol: string) {
  writeSymbols(readSymbols().add(symbol));
}

export async function removeFromWatchlist(symbol: string) {
  const symbols = readSymbols();

  symbols.delete(symbol);
  writeSymbols(symbols);
}

export function subscribeToOtherTabs(onChange: () => void) {
  function changeOnWatchlistEvent(event: StorageEvent) {
    if (event.key === STORAGE_KEY || event.key === null) {
      onChange();
    }
  }

  window.addEventListener("storage", changeOnWatchlistEvent);

  return () => window.removeEventListener("storage", changeOnWatchlistEvent);
}
