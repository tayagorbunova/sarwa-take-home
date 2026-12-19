import { type RefObject, useLayoutEffect, useState } from "react";

type Size = {
  width: number;
  height: number;
};

export function useElementSize(ref: RefObject<HTMLElement | null>) {
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });

  useLayoutEffect(() => {
    const element = ref.current;

    if (!element) {
      return;
    }

    setSize({ width: element.clientWidth, height: element.clientHeight });

    const observer = new ResizeObserver(([entry]) => {
      if (entry) {
        setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
      }
    });
    observer.observe(element);

    return () => observer.disconnect();
  }, [ref]);

  return size;
}
