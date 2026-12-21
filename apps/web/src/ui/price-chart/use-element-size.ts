import { type RefObject, useLayoutEffect, useState } from "react";

type ElementSize = {
  width: number;
  height: number;
  fontSize: number;
};

const NOT_MEASURED: ElementSize = { width: 0, height: 0, fontSize: 0 };

function measure(element: HTMLElement): ElementSize {
  return {
    width: element.offsetWidth,
    height: element.offsetHeight,
    fontSize: Number.parseFloat(getComputedStyle(element).fontSize),
  };
}

export function useElementSize(ref: RefObject<HTMLElement | null>) {
  const [size, setSize] = useState(NOT_MEASURED);

  useLayoutEffect(() => {
    const element = ref.current;

    if (!element) {
      return;
    }

    setSize(measure(element));

    const observer = new ResizeObserver(() => setSize(measure(element)));
    observer.observe(element);

    return () => observer.disconnect();
  }, [ref]);

  return size;
}
