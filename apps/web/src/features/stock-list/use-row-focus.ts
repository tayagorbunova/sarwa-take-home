import { type RefObject, useEffect, useRef } from "react";
import { moveFocus } from "@/shared/move-focus.ts";

type RowFocusOptions = {
  headingRef: RefObject<HTMLElement | null>;
  watchlist: ReadonlySet<string>;
  rowCount: number;
};

export function useRowFocus({ headingRef, watchlist, rowCount }: RowFocusOptions) {
  const rowsRef = useRef<HTMLUListElement>(null);
  const removedRowIndex = useRef<number | null>(null);
  const firstNewRowIndex = useRef<number | null>(null);

  useEffect(() => {
    const index = removedRowIndex.current;
    removedRowIndex.current = null;

    if (index === null || document.activeElement !== document.body) {
      return;
    }

    const rows = rowsRef.current?.children ?? [];
    const nextRow = rows[Math.min(index, rows.length - 1)];
    const target = nextRow?.querySelector("button") ?? headingRef.current;

    if (target !== null) {
      moveFocus(target);
    }
  }, [headingRef, watchlist]);

  useEffect(() => {
    const index = firstNewRowIndex.current;

    if (index === null || rowCount <= index) {
      return;
    }

    firstNewRowIndex.current = null;

    const link = rowsRef.current?.children[index]?.querySelector("a");

    if (link && document.activeElement === document.body) {
      moveFocus(link);
    }
  }, [rowCount]);

  function focusAfterRemoval(index: number) {
    removedRowIndex.current = index;
  }

  function focusAfterLoad() {
    firstNewRowIndex.current = rowCount;
  }

  return { rowsRef, focusAfterRemoval, focusAfterLoad };
}
