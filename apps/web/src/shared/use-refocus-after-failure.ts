import { type RefObject, useEffect, useRef } from "react";
import { moveFocus } from "./move-focus.ts";

export function useRefocusAfterFailure(heading: RefObject<HTMLElement | null>, isFailed: boolean) {
  const focusWasInFailure = useRef(false);

  useEffect(() => {
    if (isFailed) {
      return;
    }

    if (
      focusWasInFailure.current &&
      heading.current !== null &&
      document.activeElement === document.body
    ) {
      moveFocus(heading.current);
    }

    focusWasInFailure.current = false;
  }, [heading, isFailed]);

  return function rememberFailureFocus() {
    focusWasInFailure.current = true;
  };
}
