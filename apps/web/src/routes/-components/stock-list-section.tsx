import type { HistoryPoint, Stock } from "@sarwa-take-home/contracts";
import { type ComponentProps, useState } from "react";
import { StockList } from "@/features/stock-list";
import { GalleryExample, GalleryExamples, GallerySection } from "./gallery-section.tsx";
import styles from "./stock-list-section.module.css";

type Example = {
  caption: string;
  status: ComponentProps<typeof StockList>["status"];
  view?: ComponentProps<typeof StockList>["view"];
  starred?: readonly string[];
  query: string;
  width: "list" | "narrow" | "phone";
};

const OPEN = Date.UTC(2026, 11, 18, 14, 30);

const QUARTER_HOUR_MS = 15 * 60 * 1000;

const TREND_POINTS = 22;

const LISTED_AT = OPEN + (TREND_POINTS - 1) * QUARTER_HOUR_MS;

function dayTrend(from: number, to: number): HistoryPoint[] {
  return Array.from({ length: TREND_POINTS }, (_, index) => {
    const progress = index / (TREND_POINTS - 1);
    const wave = Math.sin(index / 2.5) * Math.abs(to - from) * 0.4;

    return {
      time: OPEN + index * QUARTER_HOUR_MS,
      price: (from + (to - from) * progress + wave).toFixed(2),
      session: "regular",
    };
  });
}

function listed(symbol: string, name: string, previousClose: string, price: string): Stock {
  return {
    symbol,
    name,
    trend: dayTrend(Number(previousClose), Number(price)),
    quote: {
      symbol,
      price,
      time: LISTED_AT,
      session: "regular",
      regularSession: {
        date: "2026-12-18",
        open: previousClose,
        high: price,
        low: previousClose,
        close: null,
        previousClose,
        volume: 1_000_000,
      },
    },
  };
}

const STOCKS = [
  listed("AAPL", "Apple", "330.81", "334.88"),
  listed("GOOG", "Alphabet", "286.42", "277.02"),
  listed("NVDA", "NVIDIA", "137.55", "141.66"),
  listed("MSFT", "Microsoft", "443.30", "450.39"),
  listed("AMZN", "Amazon", "268.14", "263.80"),
];

const STRESS_STOCKS = [
  listed("DIA", "State Street SPDR Dow Jones Industrial Average ETF", "492.66", "494.91"),
  listed("BRK.A", "Berkshire Hathaway", "708120.15", "712345.67"),
  listed("2222", "أرامكو السعودية", "24.18", "23.96"),
  listed("PG", "Procter & Gamble", "174.98", "174.98"),
  listed("LLY", "Eli Lilly", "1302.70", "1317.42"),
];

const STARRED_AT_FIRST = ["AAPL", "NVDA", "DIA"];

const EXAMPLES: readonly Example[] = [
  { caption: "Loading", status: { kind: "loading" }, query: "", width: "list" },
  {
    caption: "Loading, under 26rem: the change bar narrows to match the percent",
    status: { kind: "loading" },
    query: "",
    width: "narrow",
  },
  { caption: "Couldn’t load", status: { kind: "failed" }, query: "", width: "list" },
  {
    caption: "Live prices",
    status: { kind: "ready", stocks: STOCKS, isFrozen: false },
    query: "",
    width: "list",
  },
  {
    caption: "While the connection is down: prices, changes and trend lines freeze in grey",
    status: { kind: "ready", stocks: STOCKS, isFrozen: true },
    query: "",
    width: "list",
  },
  {
    caption: "Under 26rem: the trend line hides and the change shows as a percent",
    status: { kind: "ready", stocks: STOCKS, isFrozen: false },
    query: "",
    width: "narrow",
  },
  {
    caption:
      "Stress: a long name, no logo, a six-figure price, a right-to-left name and a flat day",
    status: { kind: "ready", stocks: STRESS_STOCKS, isFrozen: false },
    query: "",
    width: "list",
  },
  {
    caption: "Stress, at the narrowest phone",
    status: { kind: "ready", stocks: STRESS_STOCKS, isFrozen: false },
    query: "",
    width: "phone",
  },
  {
    caption: "Searching by the start of a symbol: GOOG finds Alphabet",
    status: { kind: "ready", stocks: STOCKS, isFrozen: false },
    query: "goog",
    width: "list",
  },
  {
    caption: "Watchlist: only starred stocks. Unstarring one removes its row at once.",
    status: { kind: "ready", stocks: STOCKS, isFrozen: false },
    view: "watchlist",
    query: "",
    width: "list",
  },
  {
    caption: "Empty watchlist, with no search",
    status: { kind: "ready", stocks: STOCKS, isFrozen: false },
    view: "watchlist",
    starred: [],
    query: "",
    width: "phone",
  },
  {
    caption: "No match, with a long query",
    status: { kind: "ready", stocks: STOCKS, isFrozen: false },
    query: "berkshirehathawayclassashares",
    width: "phone",
  },
  {
    caption: "No match, with a right-to-left query ending in a number",
    status: { kind: "ready", stocks: STOCKS, isFrozen: false },
    query: "أرامكو 2",
    width: "list",
  },
];

function ExampleList({ example }: { example: Example }) {
  const [view, setView] = useState(example.view ?? "all");
  const [query, setQuery] = useState(example.query);
  const [watchlist, setWatchlist] = useState<ReadonlySet<string>>(
    new Set(example.starred ?? STARRED_AT_FIRST),
  );

  function star(stock: Stock) {
    setWatchlist((symbols) => new Set(symbols).add(stock.symbol));
  }

  function unstar(stock: Stock) {
    setWatchlist((symbols) => new Set([...symbols].filter((symbol) => symbol !== stock.symbol)));
  }

  return (
    <div className={styles.frame} data-width={example.width}>
      <StockList
        status={example.status}
        view={view}
        onViewChange={setView}
        watchlist={watchlist}
        onStar={star}
        onUnstar={unstar}
        query={query}
        onQueryChange={setQuery}
        onRetry={() => {}}
      />
    </div>
  );
}

export function StockListSection() {
  return (
    <GallerySection
      title="Stock list"
      description="All shows every stock, and Watchlist only the starred ones, with their count. Each stock’s logo, name and symbol, a star that adds it to the watchlist or takes it out, its trend line for the day, its live price and the change since the last close. Search matches any part of a name or the start of a symbol. While the list loads, placeholder bars stand in for the rows. While the connection is down, prices stop and turn grey, with their changes and trend lines, until it’s back. An empty watchlist says so and hides the search. When a row leaves the Watchlist view, focus moves to the next row’s star, or the one above if it was the last row, or to the heading if none is left. Screen readers hear when the list is loading, how many stocks show once it loads or a search changes, and when it fails. Try again moves focus to the heading."
    >
      <GalleryExamples layout="column">
        {EXAMPLES.map((example) => (
          <GalleryExample key={example.caption} caption={example.caption}>
            <ExampleList example={example} />
          </GalleryExample>
        ))}
      </GalleryExamples>
    </GallerySection>
  );
}
