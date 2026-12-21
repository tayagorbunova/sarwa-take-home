import type { Stock } from "@sarwa-take-home/contracts";
import { useEffect, useRef } from "react";
import { m } from "@/paraglide/messages.js";
import { Button } from "@/ui/button/button.tsx";
import { SearchField } from "@/ui/search-field/search-field.tsx";
import { VisuallyHidden } from "@/ui/visually-hidden/visually-hidden.tsx";
import { PlaceholderRows } from "./placeholder-rows.tsx";
import styles from "./stock-list.module.css";
import { StockRow } from "./stock-row.tsx";
import { useAnnouncement } from "./use-announcement.ts";

export type ListStatus =
  { kind: "loading" } | { kind: "failed" } | { kind: "ready"; stocks: Stock[]; isFrozen: boolean };

type Stars = {
  watchlist: ReadonlySet<string>;
  onStar: (stock: Stock) => void;
  onUnstar: (stock: Stock) => void;
};

type StockListProps = Stars & {
  status: ListStatus;
  query: string;
  onQueryChange: (query: string) => void;
  onRetry: () => void;
};

type Shown =
  | { kind: "loading" }
  | { kind: "failed" }
  | { kind: "rows"; stocks: Stock[]; isFrozen: boolean }
  | { kind: "no match"; query: string };

type BodyProps = Stars & {
  shown: Shown;
  onRetry: () => void;
  onFailureFocus: () => void;
};

const FIRST_STRONG_ISOLATE = "\u2068";

const POP_DIRECTIONAL_ISOLATE = "\u2069";

function matchesSearch(stock: Stock, query: string) {
  const text = query.toLowerCase();

  return stock.name.toLowerCase().includes(text) || stock.symbol.toLowerCase().startsWith(text);
}

function shownFor(status: ListStatus, query: string): Shown {
  if (status.kind !== "ready") {
    return status;
  }

  const text = query.trim();
  const stocks = status.stocks.filter((stock) => matchesSearch(stock, text));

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
      return m.stocks_failed();
    case "rows":
      return m.stocks_count({ count: shown.stocks.length });
    case "no match":
      return noMatchText(shown.query);
  }
}

function Body({ shown, watchlist, onStar, onUnstar, onRetry, onFailureFocus }: BodyProps) {
  if (shown.kind === "failed") {
    return (
      <div className={styles.failed} onFocus={onFailureFocus}>
        <p className={styles.message}>{m.stocks_failed()}</p>
        <Button onClick={onRetry}>{m.stocks_try_again()}</Button>
      </div>
    );
  }

  if (shown.kind === "no match") {
    return <p className={styles.message}>{noMatchText(shown.query)}</p>;
  }

  const isLoading = shown.kind === "loading";

  return (
    <ul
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
  watchlist,
  onStar,
  onUnstar,
  query,
  onQueryChange,
  onRetry,
}: StockListProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const focusWasInFailure = useRef(false);
  const shown = shownFor(status, query);
  const announcement = useAnnouncement(announcementFor(shown));

  useEffect(() => {
    if (shown.kind === "failed") {
      return;
    }

    if (focusWasInFailure.current && document.activeElement === document.body) {
      headingRef.current?.focus();
    }

    focusWasInFailure.current = false;
  }, [shown.kind]);

  function rememberFailureFocus() {
    focusWasInFailure.current = true;
  }

  function retry() {
    headingRef.current?.focus();
    onRetry();
  }

  return (
    <div className={styles.list}>
      <h1 ref={headingRef} tabIndex={-1} className={styles.title}>
        {m.stocks_title()}
      </h1>
      <VisuallyHidden>
        <span role="status">{announcement}</span>
      </VisuallyHidden>
      {status.kind === "ready" && status.stocks.length > 0 && (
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
        watchlist={watchlist}
        onStar={onStar}
        onUnstar={onUnstar}
        onRetry={retry}
        onFailureFocus={rememberFailureFocus}
      />
    </div>
  );
}
