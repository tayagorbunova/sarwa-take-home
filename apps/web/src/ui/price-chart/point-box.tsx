import { type ReactNode, useRef } from "react";
import styles from "./point-box.module.css";
import { useElementSize } from "./use-element-size.ts";

type PointBoxProps = {
  cursorX: number;
  plotStart: number;
  plotEnd: number;
  plotTop: number;
  chartWidth: number;
  scale: number;
  children: ReactNode;
};

const BOX_GAP = 12;

export function PointBox({
  cursorX,
  plotStart,
  plotEnd,
  plotTop,
  chartWidth,
  scale,
  children,
}: PointBoxProps) {
  const ref = useRef<HTMLDivElement>(null);
  const size = useElementSize(ref);
  const gap = BOX_GAP * scale;
  const before = cursorX - gap - size.width;
  const after = cursorX + gap;
  const fitsBefore = before >= 0;
  const fitsAfter = after + size.width <= chartWidth;
  const towardMiddle = cursorX > (plotStart + plotEnd) / 2 ? before : after;
  const fitting = fitsBefore ? before : after;
  const wanted = fitsBefore === fitsAfter ? towardMiddle : fitting;
  const start = Math.max(0, Math.min(wanted, chartWidth - size.width));

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={styles.box}
      style={{ insetBlockStart: plotTop, insetInlineStart: start }}
    >
      {children}
    </div>
  );
}
