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
};

const CLOCK = LAB_CLOCKS.regular;

const STATISTICS_LOOK: KeyStatisticsLook = {
  columns: "one",
  lines: "hairline",
  volumeFormat: "short",
};

function useLiveQuote(stock: MockStock) {
  const quotes = useMockQuotes();
  const quote = quotes.find((candidate) => candidate.symbol === stock.symbol) ?? mockQuote(stock);
  const shift = mockPriceAt(stock, CLOCK) / stock.price;

  function shifted(price: number) {
    return Math.round(price * shift * 100) / 100;
  }

  return {
    ...quote,
    price: shifted(quote.price),
    range: { low: shifted(quote.range.low), high: shifted(quote.range.high) },
  };
}

export function StockPane({ stock, chart }: StockPaneProps) {
  const quote = useLiveQuote(stock);
  const numbers = mockKeyNumbers(stock, CLOCK, quote.price, quote.range);

  return (
    <article className={styles.pane}>
      <BackLink />
      <div className={styles.sections}>
        <StockTop
          look={APPROVED_LOOK}
          stock={stock}
          quote={quote}
          clock={CLOCK}
          historyStatus="ready"
          chart={chart}
        />
        <KeyStatistics status={{ kind: "ready", numbers }} clock={CLOCK} look={STATISTICS_LOOK} />
      </div>
    </article>
  );
}
