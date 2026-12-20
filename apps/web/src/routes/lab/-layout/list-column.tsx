import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { MOMENT_CLOCKS } from "@/routes/lab/-market-status/market-clock.ts";
import { ZONES } from "@/routes/lab/-market-status/clock-format.ts";
import { type ClocksLook, LiveClocks } from "@/routes/lab/-market-status/states.tsx";
import { useMockQuotes } from "@/routes/lab/-mock/mock-market.ts";
import { useStarred } from "@/routes/lab/-mock/mock-watchlist.ts";
import { defaultsOf } from "@/routes/lab/-switcher/controls.ts";
import {
  EmptyWatchlist,
  QUIET_CONTROLS,
  QuietList,
  QuietPlaceholders,
  type RowLinkProps,
} from "@/routes/lab/-stock-list/quiet-list.tsx";
import { SegmentedControl } from "@/ui/segmented-control/segmented-control.tsx";
import { useLabApp } from "./lab-app.ts";
import styles from "./list-column.module.css";
import { OPENED_FROM_LIST } from "./list-history.ts";

export type ListFilter = "all" | "watchlist";

type ListColumnProps = {
  initialFilter?: ListFilter;
  initialQuery?: string;
  watchlist?: ReadonlySet<string>;
  isLoading?: boolean;
  frozen?: boolean;
  missingStatus?: "loading" | "unavailable";
  clockStart?: number;
};

const LIST_VALUES = defaultsOf(QUIET_CONTROLS);

const CLOCKS_LOOK: ClocksLook = {
  zone: ZONES["this browser"],
  zoneLabel: "your time",
  showsTimeLeft: true,
};

function StockLink({ quote, className }: RowLinkProps) {
  const app = useLabApp();

  return (
    <Link
      to={`${app}/stocks/$symbol`}
      params={{ symbol: quote.symbol }}
      search={{}}
      state={OPENED_FROM_LIST}
      dir="auto"
      translate="no"
      className={className}
    >
      {quote.name}
    </Link>
  );
}

function matches(query: string, name: string, symbol: string) {
  const needle = query.trim().toLowerCase();

  return name.toLowerCase().includes(needle) || symbol.toLowerCase().startsWith(needle);
}

export function ListColumn({
  initialFilter = "all",
  initialQuery = "",
  watchlist,
  isLoading = false,
  frozen,
  missingStatus,
  clockStart = MOMENT_CLOCKS["regular hours"],
}: ListColumnProps) {
  const [filter, setFilter] = useState(initialFilter);
  const [query, setQuery] = useState(initialQuery);
  const quotes = useMockQuotes();
  const stored = useStarred();
  const starred = watchlist ?? stored;

  const loaded = isLoading ? [] : quotes;
  const listed =
    filter === "watchlist" ? loaded.filter((quote) => starred.has(quote.symbol)) : loaded;
  const shown = listed.filter((quote) => matches(query, quote.name, quote.symbol));

  return (
    <div className={styles.column}>
      <LiveClocks key={clockStart} look={CLOCKS_LOOK} start={clockStart} missing={missingStatus} />

      <div className={styles.head}>
        <h1 className={styles.title}>Stocks</h1>
        <SegmentedControl
          label="Show"
          options={[
            { value: "all", label: "All" },
            { value: "watchlist", label: `Watchlist ${starred.size}` },
          ]}
          value={filter}
          onValueChange={setFilter}
        />
      </div>

      {listed.length > 0 && (
        <label className={styles.search}>
          <MagnifyingGlassIcon aria-hidden="true" className={styles.searchIcon} />
          <input
            type="search"
            value={query}
            placeholder="Search by name or symbol"
            aria-label="Search stocks"
            className={styles.searchInput}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
      )}

      {isLoading && <QuietPlaceholders values={LIST_VALUES} label="Loading stocks" />}
      {!isLoading && filter === "watchlist" && starred.size === 0 && <EmptyWatchlist />}
      {listed.length > 0 && shown.length === 0 && query !== "" && (
        <p className={styles.noMatch}>
          No stocks match “<bdi>{query.trim()}</bdi>”
        </p>
      )}
      <QuietList values={LIST_VALUES} quotes={shown} renderLink={StockLink} frozen={frozen} />
    </div>
  );
}
