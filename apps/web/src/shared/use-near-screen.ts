import { useEffect, useEffectEvent } from "react";

const WITHIN_A_SCREEN_BELOW = "0px 0px 100% 0px";

export function useNearScreen(element: Element | null, onNear: () => void) {
  const notify = useEffectEvent(onNear);

  useEffect(() => {
    if (element === null) {
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          notify();
        }
      },
      { rootMargin: WITHIN_A_SCREEN_BELOW },
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, [element]);
}
