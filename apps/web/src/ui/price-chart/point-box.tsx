import { useDirection } from "@base-ui/react/direction-provider";
import { type ReactNode, useRef } from "react";
import styles from "./point-box.module.css";
import { useElementSize } from "./use-element-size.ts";

type PointBoxProps = {
  cursorX: number;
  plotStart: number;
  plotEnd: number;
  plotTop: number;
  chartWidth: number;
  textScale: number;
  children: ReactNode;
};

const BOX_GAP = 12;

export function PointBox({
  cursorX,
  plotStart,
  plotEnd,
  plotTop,
  chartWidth,
  textScale,
  children,
}: PointBoxProps) {
  const ref = useRef<HTMLDivElement>(null);
  const size = useElementSize(ref);
  const direction = useDirection();
  const gap = BOX_GAP * textScale;
  const before = cursorX - gap - size.width;
  const after = cursorX + gap;
  const fitsBefore = before >= 0;
  const fitsAfter = after + size.width <= chartWidth;
  const towardMiddle = cursorX > (plotStart + plotEnd) / 2 ? before : after;
  const fitting = fitsBefore ? before : after;
  const wanted = fitsBefore === fitsAfter ? towardMiddle : fitting;
  const left = Math.max(0, Math.min(wanted, chartWidth - size.width));

  return (
    <div
      ref={ref}
      aria-hidden="true"
      dir={direction}
      className={styles.box}
      style={{ insetBlockStart: plotTop, left }}
    >
      {children}
    </div>
  );
}
