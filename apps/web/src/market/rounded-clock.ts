import { serverNow, watchServerClock } from "./server-clock.ts";

type RoundedClockOptions = {
  step: number;
  checkEvery: number;
};

export function roundedClock({ step, checkEvery }: RoundedClockOptions) {
  function read() {
    const now = serverNow();

    return now - (now % step);
  }

  function watch(onChange: () => void) {
    const timer = setInterval(onChange, checkEvery);
    const stopWatching = watchServerClock(onChange);

    return () => {
      clearInterval(timer);
      stopWatching();
    };
  }

  return { read, watch };
}
