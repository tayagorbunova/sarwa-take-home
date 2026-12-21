import { useEffect, useState } from "react";

const ANNOUNCE_DELAY_MS = 500;

export function useAnnouncement(message: string) {
  const [announced, setAnnounced] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setAnnounced(message);
    }, ANNOUNCE_DELAY_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [message]);

  return announced;
}
