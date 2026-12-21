import type { Stock } from "@sarwa-take-home/contracts";
import { type RefObject, useEffect, useRef } from "react";
import { m } from "@/paraglide/messages.js";
import { useAnnouncement } from "@/shared/use-announcement.ts";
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

export type ListStatus =
  | { kind: "loading" }
  | { kind: "failed"; isRetrying: boolean }
  | { kind: "ready"; stocks: Stock[]; isFrozen: boolean };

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
  };

type Shown =
  | { kind: "loading" }
  | { kind: "failed"; isRetrying: boolean }
  | { kind: "rows"; stocks: Stock[]; isFrozen: boolean }
  | { kind: "no match"; query: string }
  | { kind: "empty watchlist" };

type BodyProps = Stars &
  Rows & {
    shown: Shown;
    rowsRef: RefObject<HTMLUListElement | null>;
    onRetry: () => void;
    onFailureFocus: () => void;
  };

const FIRST_STRONG_ISOLATE = "\u2068";

const POP_DIRECTIONAL_ISOLATE = "\u2069";

function matchesSearch(stock: Stock, query: string) {
  const text = query.toLowerCase();

  return stock.name.toLowerCase().includes(text) || stock.symbol.toLowerCase().startsWith(text);
}

function starredStocks(status: ListStatus, watchlist: ReadonlySet<string>) {
  if (status.kind !== "ready") {
    return [];
  }

  return status.stocks.filter((stock) => watchlist.has(stock.symbol));
}

function listedStocks(status: ListStatus, view: ListView, starred: Stock[]) {
  if (status.kind !== "ready") {
    return [];
  }

  return view === "all" ? status.stocks : starred;
}

function shownFor(status: ListStatus, listed: Stock[], view: ListView, query: string): Shown {
  if (status.kind !== "ready") {
    return status;
  }

  if (view === "watchlist" && listed.length === 0) {
    return { kind: "empty watchlist" };
  }

  const text = query.trim();
  const stocks = listed.filter((stock) => matchesSearch(stock, text));

  if (stocks.length === 0 && text !== "") {
    return { kind: "no match", query: text };
  }

  return { kind: "rows", stocks, isFrozen: status.isFrozen };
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
      return m.stocks_count({ count: shown.stocks.length });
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
  onFailureFocus,
}: BodyProps) {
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

  return (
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
    </ul>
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
}: StockListProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const rowsRef = useRef<HTMLUListElement>(null);
  const removedRowIndex = useRef<number | null>(null);
  const starred = starredStocks(status, watchlist);
  const starredCount = status.kind === "ready" ? starred.length : watchlist.size;
  const listed = listedStocks(status, view, starred);
  const shown = shownFor(status, listed, view, query);
  const announcement = useAnnouncement(announcementFor(shown));
  const rememberFailureFocus = useRefocusAfterFailure(headingRef, shown.kind === "failed");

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
              label: m.stocks_view_watchlist({ count: starredCount }),
            },
          ]}
          value={view}
          onValueChange={onViewChange}
        />
      </div>
      <VisuallyHidden>
        <span role="status">{announcement}</span>
      </VisuallyHidden>
      {listed.length > 0 && (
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
        onFailureFocus={rememberFailureFocus}
      />
    </div>
  );
}
