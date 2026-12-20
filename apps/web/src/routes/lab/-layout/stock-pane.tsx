import {
  KeyStatistics,
  type KeyStatisticsLook,
} from "@/routes/lab/-key-numbers/key-statistics.tsx";
import { LAB_CLOCKS, mockKeyNumbers, mockPriceAt } from "@/routes/lab/-mock/mock-history.ts";
import { mockQuote, useMockQuotes } from "@/routes/lab/-mock/mock-market.ts";
import type { MockStock } from "@/routes/lab/-mock/stocks.ts";
import { APPROVED_LOOK, StockTop } from "@/routes/lab/-stock-page/stock-top.tsx";
import { BackLink } from "./back-link.tsx";
import styles from "./stock-pane.module.css";

type StockPaneProps = {
  stock: MockStock;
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

  return { ...quote, price: Math.round(quote.price * shift * 100) / 100 };
}

export function StockPane({ stock }: StockPaneProps) {
  const quote = useLiveQuote(stock);
  const numbers = mockKeyNumbers(stock, CLOCK, quote.price);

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
        />
        <KeyStatistics status={{ kind: "ready", numbers }} clock={CLOCK} look={STATISTICS_LOOK} />
      </div>
    </article>
  );
}
