import { useRouter } from "@tanstack/react-router";
import { useState } from "react";

export function useHeadingFocus() {
  const router = useRouter();
  const [isFocusDue, setIsFocusDue] = useState(() => router.state.resolvedLocation !== undefined);

  function headingRef(heading: HTMLHeadingElement | null) {
    if (heading !== null && isFocusDue && document.activeElement === document.body) {
      heading.focus();
    }
  }

  return { headingRef, focusNextHeading: () => setIsFocusDue(true) };
}
