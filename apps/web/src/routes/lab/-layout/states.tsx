import { MOCK_STOCKS } from "@/routes/lab/-mock/stocks.ts";
import { PhoneFrame, Specimen } from "@/routes/lab/-switcher/specimen.tsx";
import { ScreenColumn } from "./app-screen.tsx";
import { ListColumn } from "./list-column.tsx";
import styles from "./states.module.css";
import { StockNotFound } from "./stock-not-found.tsx";
import { StockPane } from "./stock-pane.tsx";

const NO_STARS: ReadonlySet<string> = new Set();

const LONG_WORD = "BerkshireHathawayClassBCommonStockOnTheNewYorkStockExchange";

const LONG_SYMBOL = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".repeat(2);

const LONGEST_NAMED = MOCK_STOCKS.reduce((longest, stock) =>
  stock.name.length > longest.name.length ? stock : longest,
);

export function ListViewsState() {
  return (
    <ScreenColumn>
      <div className={styles.stack}>
        <Specimen label="Watchlist">
          <ListColumn initialFilter="watchlist" />
        </Specimen>
        <Specimen label="Empty watchlist">
          <ListColumn initialFilter="watchlist" watchlist={NO_STARS} />
        </Specimen>
        <Specimen label="Search with matches">
          <ListColumn initialQuery="micro" />
        </Specimen>
        <Specimen label="Search with no match">
          <ListColumn initialQuery="zzz" />
        </Specimen>
        <Specimen label="No match in the watchlist">
          <ListColumn initialFilter="watchlist" initialQuery="Tesla" />
        </Specimen>
      </div>
    </ScreenColumn>
  );
}

export function NotFoundState() {
  return (
    <ScreenColumn>
      <Specimen label="An unknown symbol, as at /lab/layout/stocks/NOPE">
        <StockNotFound symbol="NOPE" />
      </Specimen>
    </ScreenColumn>
  );
}

export function StressState() {
  return (
    <ScreenColumn>
      <div className={styles.stack}>
        <Specimen label="Search for one long word">
          <ListColumn initialQuery={LONG_WORD} />
        </Specimen>
        <Specimen label="Search in Arabic, with an emoji">
          <ListColumn initialQuery="أبل 🍎" />
        </Specimen>
        <Specimen label={`An unknown symbol ${LONG_SYMBOL.length} letters long`}>
          <StockNotFound symbol={LONG_SYMBOL} />
        </Specimen>
        <Specimen label="The longest name, on its page">
          <StockPane stock={LONGEST_NAMED} />
        </Specimen>
        <Specimen label="A long search at 320px">
          <PhoneFrame>
            <ListColumn initialQuery={LONG_WORD} />
          </PhoneFrame>
        </Specimen>
        <Specimen label="A long unknown symbol at 320px">
          <PhoneFrame>
            <StockNotFound symbol={LONG_SYMBOL} />
          </PhoneFrame>
        </Specimen>
      </div>
    </ScreenColumn>
  );
}
