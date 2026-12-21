import { type RefObject, useLayoutEffect, useState } from "react";

type ChartBox = {
  width: number;
  height: number;
  fontSize: number;
};

const NOT_MEASURED: ChartBox = { width: 0, height: 0, fontSize: 0 };

function measure(element: HTMLElement): ChartBox {
  return {
    width: element.clientWidth,
    height: element.clientHeight,
    fontSize: Number.parseFloat(getComputedStyle(element).fontSize),
  };
}

export function useChartBox(ref: RefObject<HTMLElement | null>) {
  const [box, setBox] = useState(NOT_MEASURED);

  useLayoutEffect(() => {
    const element = ref.current;

    if (!element) {
      return;
    }

    setBox(measure(element));

    const observer = new ResizeObserver(() => setBox(measure(element)));
    observer.observe(element);

    return () => observer.disconnect();
  }, [ref]);

  return box;
}
