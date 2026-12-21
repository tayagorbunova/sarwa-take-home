import { type RefObject, useEffect, useRef } from "react";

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
    const nextStar = nextRow?.querySelector("button");

    (nextStar ?? headingRef.current)?.focus();
  }, [headingRef, watchlist]);

  useEffect(() => {
    const index = firstNewRowIndex.current;

    if (index === null || rowCount <= index) {
      return;
    }

    firstNewRowIndex.current = null;

    if (document.activeElement === document.body) {
      rowsRef.current?.children[index]?.querySelector("a")?.focus();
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
