import { type RefObject, useEffect, useRef } from "react";

export function useRefocusAfterFailure(heading: RefObject<HTMLElement | null>, isFailed: boolean) {
  const focusWasInFailure = useRef(false);

  useEffect(() => {
    if (isFailed) {
      return;
    }

    if (focusWasInFailure.current && document.activeElement === document.body) {
      heading.current?.focus();
    }

    focusWasInFailure.current = false;
  }, [heading, isFailed]);

  return function rememberFailureFocus() {
    focusWasInFailure.current = true;
  };
}
