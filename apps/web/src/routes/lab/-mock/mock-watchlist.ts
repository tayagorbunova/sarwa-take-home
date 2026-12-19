import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();

let starred: ReadonlySet<string> = new Set(["AAPL", "NVDA", "SPY"]);

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function toggleStar(symbol: string) {
  const next = new Set(starred);

  if (next.has(symbol)) {
    next.delete(symbol);
  } else {
    next.add(symbol);
  }

  starred = next;

  for (const listener of listeners) {
    listener();
  }
}

export function useStarred() {
  return useSyncExternalStore(subscribe, () => starred);
}
