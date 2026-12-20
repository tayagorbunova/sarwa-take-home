import { useEffect, useState } from "react";

const SECOND_MS = 1000;

const MINUTE_MS = 60_000;

function currentMinute() {
  const now = Date.now();

  return now - (now % MINUTE_MS);
}

export function useCurrentMinute() {
  const [minute, setMinute] = useState(currentMinute);

  useEffect(() => {
    const timer = setInterval(() => setMinute(currentMinute()), SECOND_MS);

    return () => clearInterval(timer);
  }, []);

  return minute;
}
