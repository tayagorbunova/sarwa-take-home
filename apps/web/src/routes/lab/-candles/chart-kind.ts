import { useSyncExternalStore } from "react";
import type { ChartKind } from "@/routes/lab/-stock-page/stock-top.tsx";

const listeners = new Set<() => void>();

let kind: ChartKind = "line";

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function chooseChartKind(next: ChartKind) {
  kind = next;

  for (const listener of listeners) {
    listener();
  }
}

export function useChartKind() {
  return useSyncExternalStore(subscribe, () => kind);
}
