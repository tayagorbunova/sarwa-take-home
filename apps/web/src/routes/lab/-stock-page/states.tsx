import { useState } from "react";
import { LAB_CLOCKS, LAB_NOW, mockHistory, mockPriceAt } from "@/routes/lab/-mock/mock-history.ts";
import { type MockQuote, mockQuote, useMockQuotes } from "@/routes/lab/-mock/mock-market.ts";
import { MOCK_STOCKS, type MockStock } from "@/routes/lab/-mock/stocks.ts";
import { cssVariables, pxToRem } from "@/routes/lab/-switcher/css-variables.ts";
import { PhoneFrame, Specimen } from "@/routes/lab/-switcher/specimen.tsx";
import { changeDirection, formatPrice } from "@/routes/lab/-stock-list/format.ts";
import { type ChartSelection, NO_SELECTION, PriceChart } from "./price-chart.tsx";
import { pointLabel, pointTime } from "./readout.ts";
import styles from "./stock-page-lab.module.css";
import { type HistoryStatus, STOCK_CHOICES, StockTop, type StockTopLook } from "./stock-top.tsx";

export type StateProps = {
  look: StockTopLook;
};

export const LIVE_CLOCK_CHOICES = [
  "regular hours",
  "after hours",
  "overnight",
  "pre-market",
] as const;

type LiveClock = (typeof LIVE_CLOCK_CHOICES)[number];

const LIVE_CLOCKS: Record<LiveClock, number> = {
  "regular hours": LAB_CLOCKS.regular,
  "after hours": LAB_CLOCKS.afterHours,
  overnight: LAB_CLOCKS.overnight,
  "pre-market": LAB_CLOCKS.preMarket,
};

type LiveStateProps = StateProps & {
  symbol: (typeof STOCK_CHOICES)[number];
  clock: LiveClock;
};

type StockCase = {
  label: string;
  stock: MockStock;
  clock: number;
  historyStatus?: HistoryStatus;
};

type CaseTopProps = StateProps & {
  stockCase: StockCase;
};

type CaseListProps = StateProps & {
  cases: readonly StockCase[];
};

const APPLE: MockStock = { symbol: "AAPL", name: "Apple", price: 337.76, previousClose: 328.73 };

const SESSION_CASES: readonly StockCase[] = [
  {
    label: "The trading day has just begun, Thursday 8:00 PM ET, so one point",
    stock: APPLE,
    clock: LAB_CLOCKS.opening,
  },
  {
    label: "Start of the trading day, Thursday 8:10 PM ET",
    stock: APPLE,
    clock: LAB_CLOCKS.startOfDay,
  },
  { label: "Overnight, Friday 1:30 AM ET", stock: APPLE, clock: LAB_CLOCKS.overnight },
  { label: "Pre-market, Friday 7:30 AM ET", stock: APPLE, clock: LAB_CLOCKS.preMarket },
  { label: "Regular hours, Friday 2:05 PM ET", stock: APPLE, clock: LAB_CLOCKS.regular },
  { label: "After hours, Friday 6:30 PM ET", stock: APPLE, clock: LAB_CLOCKS.afterHours },
  {
    label: "Weekend, Saturday 11:00 AM ET, so Friday's chart",
    stock: APPLE,
    clock: LAB_CLOCKS.weekend,
  },
];

const DATA_CASES: readonly StockCase[] = [
  {
    label: "Loss",
    stock: { symbol: "LLY", name: "Eli Lilly", price: 1315, previousClose: 1325 },
    clock: LAB_NOW,
  },
  {
    label: "No change",
    stock: { symbol: "ABBV", name: "AbbVie", price: 284.88, previousClose: 284.88 },
    clock: LAB_NOW,
  },
  {
    label: "No logo file, so the first letter",
    stock: { symbol: "BRK.B", name: "Berkshire Hathaway", price: 576.17, previousClose: 566.62 },
    clock: LAB_NOW,
  },
  { label: "Chart loading", stock: APPLE, clock: LAB_NOW, historyStatus: "loading" },
  { label: "Chart failed to load", stock: APPLE, clock: LAB_NOW, historyStatus: "failed" },
  { label: "No price history", stock: APPLE, clock: LAB_NOW, historyStatus: "empty" },
];

const WORST_CASES: readonly StockCase[] = [
  {
    label: "Longest name, after hours",
    stock: {
      symbol: "DIA",
      name: "State Street SPDR Dow Jones Industrial Average ETF",
      price: 495.34,
      previousClose: 489.09,
    },
    clock: LAB_CLOCKS.afterHours,
  },
  {
    label: "Biggest price, after hours",
    stock: {
      symbol: "BRK.A",
      name: "Berkshire Hathaway Class A",
      price: 812_345.67,
      previousClose: 799_999.99,
    },
    clock: LAB_CLOCKS.afterHours,
  },
  {
    label: "Biggest gain",
    stock: { symbol: "MOON", name: "Moonshot Therapeutics", price: 98.76, previousClose: 7.38 },
    clock: LAB_NOW,
  },
  {
    label: "Biggest loss, pre-market",
    stock: { symbol: "CRSH", name: "Crash Industries", price: 0.42, previousClose: 41.5 },
    clock: LAB_CLOCKS.preMarket,
  },
  {
    label: "Arabic name",
    stock: { symbol: "ARMCO", name: "أرامكو السعودية", price: 27.4, previousClose: 27.9 },
    clock: LAB_NOW,
  },
  {
    label: "Chinese name",
    stock: { symbol: "BABA", name: "阿里巴巴集团", price: 152.3, previousClose: 149.8 },
    clock: LAB_NOW,
  },
  {
    label: "Emoji in the name",
    stock: { symbol: "RKLB", name: "🚀 Rocket Lab", price: 54.12, previousClose: 51.3 },
    clock: LAB_NOW,
  },
];

const BREAKOUT_JUMP = 1.06;

function quoteAt(stock: MockStock, clock: number): MockQuote {
  return { ...mockQuote(stock), price: mockPriceAt(stock, clock) };
}

function CaseTop({ look, stockCase }: CaseTopProps) {
  return (
    <StockTop
      look={look}
      stock={stockCase.stock}
      quote={quoteAt(stockCase.stock, stockCase.clock)}
      clock={stockCase.clock}
      historyStatus={stockCase.historyStatus ?? "ready"}
    />
  );
}

function CaseList({ look, cases }: CaseListProps) {
  return cases.map((stockCase) => (
    <Specimen key={stockCase.label} label={stockCase.label}>
      <CaseTop look={look} stockCase={stockCase} />
    </Specimen>
  ));
}

function BreakoutChart({ look }: StateProps) {
  const [selection, setSelection] = useState<ChartSelection>(NO_SELECTION);
  const livePrice = Math.round(APPLE.price * BREAKOUT_JUMP * 100) / 100;
  const history = mockHistory(APPLE, "1D", livePrice, LAB_NOW);

  function describePoint(index: number) {
    const point = history.points[index];

    return point ? `${pointLabel("1D", point)}, ${formatPrice(point.price)}` : "";
  }

  return (
    <div
      style={cssVariables({
        "--chart-height": pxToRem(look.chartHeight),
        "--line-width": `${look.lineWidth}px`,
      })}
    >
      <PriceChart
        label="Apple price chart, 1 day"
        summary="The live price jumps 6% above the day's range"
        describePoint={describePoint}
        timeTag={(index) => {
          const point = history.points[index];

          return point ? pointTime("1D", point) : "";
        }}
        series={{ kind: "line", history, fill: look.fill }}
        baseline={APPLE.previousClose}
        showBaseline
        direction={changeDirection({ from: APPLE.previousClose, to: livePrice })}
        timeLabels={look.timeLabels}
        priceLabels={look.priceLabels}
        selection={selection}
        onSelectionChange={setSelection}
      />
    </div>
  );
}

export function LiveState({ look, symbol, clock }: LiveStateProps) {
  const quotes = useMockQuotes();
  const quote = quotes.find((candidate) => candidate.symbol === symbol);
  const stock = MOCK_STOCKS.find((candidate) => candidate.symbol === symbol);

  if (!quote || !stock) {
    return null;
  }

  const time = LIVE_CLOCKS[clock];
  const shift = mockPriceAt(stock, time) / stock.price;
  const shifted = { ...quote, price: Math.round(quote.price * shift * 100) / 100 };

  return (
    <main className={styles.page}>
      <StockTop look={look} stock={stock} quote={shifted} clock={time} historyStatus="ready" />
    </main>
  );
}

export function SessionsState({ look }: StateProps) {
  return (
    <main className={styles.page}>
      <CaseList look={look} cases={SESSION_CASES} />
    </main>
  );
}

export function DataState({ look }: StateProps) {
  return (
    <main className={styles.page}>
      <CaseList look={look} cases={DATA_CASES} />
    </main>
  );
}

export function StressState({ look }: StateProps) {
  return (
    <main className={styles.page}>
      <CaseList look={look} cases={WORST_CASES} />
      <Specimen label="Live price jumps 6% above the day's range">
        <BreakoutChart look={look} />
      </Specimen>
      <Specimen label="All of them at 320px">
        <PhoneFrame>
          <div className={styles.stack}>
            {WORST_CASES.map((stockCase) => (
              <CaseTop key={stockCase.label} look={look} stockCase={stockCase} />
            ))}
          </div>
        </PhoneFrame>
      </Specimen>
      <Specimen label="Chart loading at 320px">
        <PhoneFrame>
          <CaseTop
            look={look}
            stockCase={{ label: "loading", stock: APPLE, clock: LAB_NOW, historyStatus: "loading" }}
          />
        </PhoneFrame>
      </Specimen>
    </main>
  );
}
