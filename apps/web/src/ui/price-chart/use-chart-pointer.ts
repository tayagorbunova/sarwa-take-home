import { bisectCenter } from "d3-array";
import { type PointerEvent, useRef } from "react";
import { type ChartSelection, NO_SELECTION } from "./chart-selection.ts";

type Drag = {
  pointerId: number;
  startX: number;
  moved: boolean;
};

type ChartPointer = {
  positions: readonly number[];
  selection: ChartSelection;
  onSelectionChange: (selection: ChartSelection) => void;
};

const TAP_SLOP = 6;

function isMouse(event: PointerEvent) {
  return event.pointerType === "mouse";
}

export function useChartPointer({ positions, selection, onSelectionChange }: ChartPointer) {
  const drag = useRef<Drag | null>(null);

  function indexAt(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();

    return bisectCenter(positions, event.clientX - bounds.left);
  }

  function hover(index: number | null) {
    onSelectionChange({ ...selection, hovered: index });
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (isMouse(event)) {
      return;
    }

    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { pointerId: event.pointerId, startX: event.clientX, moved: false };
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (isMouse(event)) {
      hover(indexAt(event));

      return;
    }

    const current = drag.current;

    if (current?.pointerId !== event.pointerId) {
      return;
    }

    if (Math.abs(event.clientX - current.startX) > TAP_SLOP) {
      current.moved = true;
    }

    if (current.moved) {
      hover(indexAt(event));
    }
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    if (isMouse(event)) {
      return;
    }

    const current = drag.current;
    drag.current = null;

    if (current?.moved === false) {
      onSelectionChange({ hovered: null, pinned: indexAt(event) });
    } else {
      onSelectionChange(NO_SELECTION);
    }
  }

  function onPointerCancel() {
    drag.current = null;
    hover(null);
  }

  function onPointerLeave(event: PointerEvent<HTMLDivElement>) {
    if (isMouse(event)) {
      hover(null);
    }
  }

  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onPointerLeave };
}
