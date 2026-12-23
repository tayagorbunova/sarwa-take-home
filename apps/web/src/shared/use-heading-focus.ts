import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { moveFocus } from "./move-focus.ts";

export function useHeadingFocus() {
  const router = useRouter();
  const [isFocusDue, setIsFocusDue] = useState(() => router.state.resolvedLocation !== undefined);

  function headingRef(heading: HTMLHeadingElement | null) {
    if (heading !== null && isFocusDue && document.activeElement === document.body) {
      moveFocus(heading);
    }
  }

  return { headingRef, focusNextHeading: () => setIsFocusDue(true) };
}
