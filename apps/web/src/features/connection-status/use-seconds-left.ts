import { useSyncExternalStore } from "react";

const SECOND_MS = 1000;

function secondsLeft(at: number | undefined) {
  return at === undefined ? undefined : Math.ceil((at - Date.now()) / SECOND_MS);
}

function watchSeconds(at: number | undefined, onTick: () => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;

  function waitForNextSecond() {
    if (at === undefined) {
      return;
    }

    const left = at - Date.now();

    if (left > 0) {
      timer = setTimeout(
        () => {
          onTick();
          waitForNextSecond();
        },
        left % SECOND_MS || SECOND_MS,
      );
    }
  }

  waitForNextSecond();

  return () => clearTimeout(timer);
}

export function useSecondsLeft(at: number | undefined) {
  return useSyncExternalStore(
    (onTick) => watchSeconds(at, onTick),
    () => secondsLeft(at),
  );
}
