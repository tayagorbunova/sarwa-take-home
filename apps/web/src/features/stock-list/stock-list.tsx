import type { Stock } from "@sarwa-take-home/contracts";
import { type RefObject, useEffect, useRef, useState } from "react";
import { m } from "@/paraglide/messages.js";
import { useAnnouncement } from "@/shared/use-announcement.ts";
import { useNearScreen } from "@/shared/use-near-screen.ts";
import { useRefocusAfterFailure } from "@/shared/use-refocus-after-failure.ts";
import { Button } from "@/ui/button/button.tsx";
import { SearchField } from "@/ui/search-field/search-field.tsx";
import { SegmentedControl } from "@/ui/segmented-control/segmented-control.tsx";
import { VisuallyHidden } from "@/ui/visually-hidden/visually-hidden.tsx";
import { PlaceholderRows } from "./placeholder-rows.tsx";
import styles from "./stock-list.module.css";
import { type RowLink, StockRow } from "./stock-row.tsx";

export const LIST_VIEWS = ["all", "watchlist"] as const;

export type ListView = (typeof LIST_VIEWS)[number];

export type MoreRows = "none" | "loading" | "failed" | "retrying";

export type ListStatus =
  | { kind: "loading" }
  | { kind: "failed"; isRetrying: boolean }
  | {
      kind: "ready";
      stocks: Stock[];
      total: number;
      more: MoreRows;
      isFrozen: boolean;
      isSearchable: boolean;
    };

type Stars = {
  watchlist: ReadonlySet<string>;
  onStar: (stock: Stock) => void;
  onUnstar: (stock: Stock) => boolean;
};

type Rows = {
  rowLink: RowLink;
  returnedFrom?: string;
};

type StockListProps = Stars &
  Rows & {
    status: ListStatus;
    view: ListView;
    onViewChange: (view: ListView) => void;
    query: string;
    onQueryChange: (query: string) => void;
    onRetry: () => void;
    onLoadMore: () => void;
  };

type Shown =
  | { kind: "loading" }
  | { kind: "failed"; isRetrying: boolean }
  | { kind: "rows"; stocks: Stock[]; total: number; more: MoreRows; isFrozen: boolean }
  | { kind: "no match"; query: string }
  | { kind: "empty watchlist" };

type BodyProps = Stars &
  Rows & {
    shown: Shown;
    rowsRef: RefObject<HTMLUListElement | null>;
    onRetry: () => void;
    onRetryMore: () => void;
    onLoadMore: () => void;
    onFailureFocus: () => void;
  };

const FIRST_STRONG_ISOLATE = "\u2068";

const POP_DIRECTIONAL_ISOLATE = "\u2069";

function shownFor(
  status: ListStatus,
  view: ListView,
  watchlist: Stars["watchlist"],
  query: string,
): Shown {
  if (view === "watchlist" && watchlist.size === 0) {
    return { kind: "empty watchlist" };
  }

  if (status.kind !== "ready") {
    return status;
  }

  const text = query.trim();

  if (status.stocks.length === 0 && text !== "") {
    return { kind: "no match", query: text };
  }

  return { ...status, kind: "rows" };
}

function noMatchText(query: string) {
  return m.stocks_no_match({ query: `${FIRST_STRONG_ISOLATE}${query}${POP_DIRECTIONAL_ISOLATE}` });
}

function announcementFor(shown: Shown) {
  switch (shown.kind) {
    case "loading":
      return m.stocks_loading();
    case "failed":
      return shown.isRetrying ? m.stocks_loading() : m.stocks_failed();
    case "rows":
      return m.stocks_count({ count: shown.total });
    case "no match":
      return noMatchText(shown.query);
    case "empty watchlist":
      return m.watchlist_empty();
  }
}

function Body({
  shown,
  rowsRef,
  rowLink,
  returnedFrom,
  watchlist,
  onStar,
  onUnstar,
  onRetry,
  onRetryMore,
  onLoadMore,
  onFailureFocus,
}: BodyProps) {
  const [end, setEnd] = useState<HTMLLIElement | null>(null);
  useNearScreen(end, onLoadMore);

  if (shown.kind === "failed") {
    return (
      <div className={styles.failed} onFocus={onFailureFocus}>
        <p className={styles.message}>{m.stocks_failed()}</p>
        <Button pending={shown.isRetrying} onClick={onRetry}>
          {m.try_again()}
        </Button>
      </div>
    );
  }

  if (shown.kind === "no match") {
    return <p className={styles.message}>{noMatchText(shown.query)}</p>;
  }

  if (shown.kind === "empty watchlist") {
    return (
      <div className={styles.empty}>
        <p>{m.watchlist_empty()}</p>
        <p className={styles.message}>{m.watchlist_empty_hint()}</p>
      </div>
    );
  }

  const isLoading = shown.kind === "loading";
  const more = shown.kind === "rows" ? shown.more : "none";

  return (
    <>
      <ul
        ref={rowsRef}
        role="list"
        aria-busy={isLoading}
        aria-hidden={isLoading || undefined}
        className={styles.rows}
      >
        {isLoading && <PlaceholderRows />}
        {shown.kind === "rows" &&
          shown.stocks.map((stock) => (
            <StockRow
              key={stock.symbol}
              stock={stock}
              link={rowLink}
              isReturnedTo={stock.symbol === returnedFrom}
              isFrozen={shown.isFrozen}
              isStarred={watchlist.has(stock.symbol)}
              onStar={onStar}
              onUnstar={onUnstar}
            />
          ))}
        {shown.kind === "rows" && more === "loading" && (
          <>
            <li key={shown.stocks.length} ref={setEnd} aria-hidden />
            <PlaceholderRows />
          </>
        )}
      </ul>
      {(more === "failed" || more === "retrying") && (
        <div className={styles.failed}>
          <p className={styles.message}>{m.stocks_more_failed()}</p>
          <Button pending={more === "retrying"} onClick={onRetryMore}>
            {m.try_again()}
          </Button>
        </div>
      )}
    </>
  );
}

export function StockList({
  status,
  view,
  onViewChange,
  rowLink,
  returnedFrom,
  watchlist,
  onStar,
  onUnstar,
  query,
  onQueryChange,
  onRetry,
  onLoadMore,
}: StockListProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const rowsRef = useRef<HTMLUListElement>(null);
  const removedRowIndex = useRef<number | null>(null);
  const firstNewRowIndex = useRef<number | null>(null);
  const shown = shownFor(status, view, watchlist, query);
  const announcement = useAnnouncement(announcementFor(shown));
  const rememberFailureFocus = useRefocusAfterFailure(headingRef, shown.kind === "failed");
  const rowCount = shown.kind === "rows" ? shown.stocks.length : 0;

  useEffect(() => {
    const index = removedRowIndex.current;
    removedRowIndex.current = null;

    if (index === null || document.activeElement !== document.body) {
      return;
    }

    const rows = rowsRef.current?.children ?? [];
    const nextRow = rows[Math.min(index, rows.length - 1)];
    const nextStar = nextRow?.querySelector<HTMLElement>(`.${styles.star} button`);

    (nextStar ?? headingRef.current)?.focus();
  }, [watchlist]);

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

  function retryMore() {
    firstNewRowIndex.current = rowCount;
    onLoadMore();
  }

  function unstarAndKeepFocus(stock: Stock) {
    const index = shown.kind === "rows" ? shown.stocks.indexOf(stock) : -1;

    const isSaved = onUnstar(stock);

    if (isSaved && view === "watchlist" && index !== -1) {
      removedRowIndex.current = index;
    }

    return isSaved;
  }

  return (
    <div className={styles.list}>
      <div className={styles.head}>
        <h1 ref={headingRef} tabIndex={-1} className={styles.title}>
          {m.stocks_title()}
        </h1>
        <SegmentedControl
          label={m.stocks_view_label()}
          options={[
            { value: "all", label: m.stocks_view_all() },
            {
              value: "watchlist",
              label: m.stocks_view_watchlist({ count: watchlist.size }),
            },
          ]}
          value={view}
          onValueChange={onViewChange}
        />
      </div>
      <VisuallyHidden>
        <span role="status">{announcement}</span>
      </VisuallyHidden>
      {status.kind === "ready" && (status.isSearchable || query.trim() !== "") && (
        <SearchField
          label={m.stocks_search_label()}
          clearLabel={m.stocks_search_clear()}
          placeholder={m.stocks_search_placeholder()}
          value={query}
          onValueChange={onQueryChange}
        />
      )}
      <Body
        shown={shown}
        rowsRef={rowsRef}
        rowLink={rowLink}
        returnedFrom={returnedFrom}
        watchlist={watchlist}
        onStar={onStar}
        onUnstar={unstarAndKeepFocus}
        onRetry={onRetry}
        onRetryMore={retryMore}
        onLoadMore={onLoadMore}
        onFailureFocus={rememberFailureFocus}
      />
    </div>
  );
}
