import {
  KeyStatistics,
  type KeyStatisticsLook,
} from "@/routes/lab/-key-numbers/key-statistics.tsx";
import { LAB_CLOCKS, mockKeyNumbers, mockPriceAt } from "@/routes/lab/-mock/mock-history.ts";
import { mockQuote, useMockQuotes } from "@/routes/lab/-mock/mock-market.ts";
import type { MockStock } from "@/routes/lab/-mock/stocks.ts";
import { APPROVED_LOOK, type ChartChoice, StockTop } from "@/routes/lab/-stock-page/stock-top.tsx";
import { BackLink } from "./back-link.tsx";
import styles from "./stock-pane.module.css";

type StockPaneProps = {
  stock: MockStock;
  chart?: ChartChoice;
  isLoading?: boolean;
  frozen?: boolean;
  clock?: number;
};

const STATISTICS_LOOK: KeyStatisticsLook = {
  columns: "one",
  lines: "hairline",
  volumeFormat: "short",
};

function useLiveQuote(stock: MockStock, clock: number) {
  const quotes = useMockQuotes();
  const quote = quotes.find((candidate) => candidate.symbol === stock.symbol) ?? mockQuote(stock);
  const shift = mockPriceAt(stock, clock) / stock.price;

  function shifted(price: number) {
    return Math.round(price * shift * 100) / 100;
  }

  return {
    ...quote,
    price: shifted(quote.price),
    range: { low: shifted(quote.range.low), high: shifted(quote.range.high) },
  };
}

export function StockPane({
  stock,
  chart,
  isLoading = false,
  frozen,
  clock = LAB_CLOCKS.regular,
}: StockPaneProps) {
  const quote = useLiveQuote(stock, clock);
  const numbers = mockKeyNumbers(stock, clock, quote.price, quote.range);

  return (
    <article className={styles.pane}>
      <BackLink />
      <div className={styles.sections}>
        <StockTop
          look={APPROVED_LOOK}
          stock={stock}
          quote={quote}
          clock={clock}
          historyStatus={isLoading ? "loading" : "ready"}
          chart={chart}
          frozen={frozen}
          priceLoading={isLoading}
        />
        <KeyStatistics
          status={isLoading ? { kind: "loading" } : { kind: "ready", numbers }}
          clock={clock}
          look={STATISTICS_LOOK}
        />
      </div>
    </article>
  );
}
