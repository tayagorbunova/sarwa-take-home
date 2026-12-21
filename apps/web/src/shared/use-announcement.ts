import { useEffect, useState } from "react";

const ANNOUNCE_DELAY_MS = 500;

const NO_BREAK_SPACE = "\u00A0";

export function useAnnouncement(message: string) {
  const [announced, setAnnounced] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setAnnounced((last) =>
        message !== "" && last === message ? `${message}${NO_BREAK_SPACE}` : message,
      );
    }, ANNOUNCE_DELAY_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [message]);

  return announced;
}
