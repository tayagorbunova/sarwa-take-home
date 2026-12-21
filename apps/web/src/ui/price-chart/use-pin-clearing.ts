import { type RefObject, useEffect, useEffectEvent } from "react";

export function usePinClearing(
  ref: RefObject<HTMLElement | null>,
  isPinned: boolean,
  clearPin: () => void,
) {
  const handlePointerDown = useEffectEvent((event: PointerEvent) => {
    if (event.target instanceof Node && !ref.current?.contains(event.target)) {
      clearPin();
    }
  });

  useEffect(() => {
    if (!isPinned) {
      return;
    }

    document.addEventListener("pointerdown", handlePointerDown);

    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [isPinned]);
}
