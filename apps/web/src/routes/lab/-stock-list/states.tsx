import { type MockQuote, mockQuote, useMockQuotes } from "@/routes/lab/-mock/mock-market.ts";
import type { MockStock } from "@/routes/lab/-mock/stocks.ts";
import { PhoneFrame, Specimen } from "@/routes/lab/-switcher/specimen.tsx";
import { ListPage } from "./list-page.tsx";
import { EmptyWatchlist, QuietList, QuietPlaceholders, type QuietValues } from "./quiet-list.tsx";

const PAGE_WIDTH = "40rem";

type StateProps = {
  values: QuietValues;
};

function withoutHistory(stock: MockStock): MockQuote {
  return { ...mockQuote(stock), points: [stock.price] };
}

const ROW_STATES = [
  {
    label: "Gain",
    quote: mockQuote({ symbol: "AAPL", name: "Apple", price: 337.76, previousClose: 328.73 }),
  },
  {
    label: "Loss",
    quote: mockQuote({ symbol: "LLY", name: "Eli Lilly", price: 1315, previousClose: 1325 }),
  },
  {
    label: "No change",
    quote: mockQuote({ symbol: "ABBV", name: "AbbVie", price: 284.88, previousClose: 284.88 }),
  },
  {
    label: "No logo file, so the first letter",
    quote: mockQuote({
      symbol: "BRK.B",
      name: "Berkshire Hathaway",
      price: 576.17,
      previousClose: 566.62,
    }),
  },
  {
    label: "No history yet, so no trend line",
    quote: withoutHistory({
      symbol: "MSFT",
      name: "Microsoft",
      price: 452.15,
      previousClose: 439.2,
    }),
  },
];

const WORST_CASES = [
  {
    label: "Longest names",
    quotes: [
      mockQuote({
        symbol: "DIA",
        name: "State Street SPDR Dow Jones Industrial Average ETF",
        price: 495.34,
        previousClose: 489.09,
      }),
      mockQuote({
        symbol: "SCALI",
        name: "Supercalifragilisticexpialidocious International Holdings",
        price: 64.2,
        previousClose: 63.5,
      }),
    ],
  },
  {
    label: "Shortest name",
    quotes: [mockQuote({ symbol: "X", name: "X", price: 31.5, previousClose: 31.9 })],
  },
  {
    label: "Biggest numbers",
    quotes: [
      mockQuote({
        symbol: "BRK.A",
        name: "Berkshire Hathaway Class A",
        price: 812_345.67,
        previousClose: 799_999.99,
      }),
      mockQuote({
        symbol: "MOON",
        name: "Moonshot Therapeutics",
        price: 98.76,
        previousClose: 7.38,
      }),
      mockQuote({ symbol: "CRSH", name: "Crash Industries", price: 0.42, previousClose: 41.5 }),
      mockQuote({ symbol: "NVR", name: "NVR", price: 7412.5, previousClose: 7412.3 }),
    ],
  },
  {
    label: "No logo and no history",
    quotes: [
      withoutHistory({ symbol: "NEWCO", name: "New Listing", price: 20, previousClose: 20 }),
    ],
  },
  {
    label: "Other scripts and emoji",
    quotes: [
      mockQuote({ symbol: "BABA", name: "阿里巴巴集团", price: 152.3, previousClose: 149.8 }),
      mockQuote({ symbol: "ARMCO", name: "أرامكو السعودية", price: 27.4, previousClose: 27.9 }),
      mockQuote({ symbol: "RKLB", name: "🚀 Rocket Lab", price: 54.12, previousClose: 51.3 }),
    ],
  },
];

export function LiveState({ values }: StateProps) {
  const quotes = useMockQuotes();

  return (
    <ListPage title="Stocks" maxInlineSize={PAGE_WIDTH}>
      <QuietList values={values} quotes={quotes} />
    </ListPage>
  );
}

export function RowStatesState({ values }: StateProps) {
  return (
    <ListPage title="Stocks" maxInlineSize={PAGE_WIDTH}>
      {ROW_STATES.map((state) => (
        <Specimen key={state.label} label={state.label}>
          <QuietList values={values} quotes={[state.quote]} />
        </Specimen>
      ))}
    </ListPage>
  );
}

export function LoadingState({ values }: StateProps) {
  return (
    <ListPage title="Stocks" maxInlineSize={PAGE_WIDTH}>
      <QuietPlaceholders values={values} label="Loading stocks…" />
    </ListPage>
  );
}

export function EmptyState() {
  return (
    <ListPage title="Watchlist" maxInlineSize={PAGE_WIDTH}>
      <EmptyWatchlist />
    </ListPage>
  );
}

export function StressState({ values }: StateProps) {
  return (
    <ListPage title="Stocks" maxInlineSize={PAGE_WIDTH}>
      {WORST_CASES.map((worstCase) => (
        <Specimen key={worstCase.label} label={worstCase.label}>
          <QuietList values={values} quotes={worstCase.quotes} />
        </Specimen>
      ))}
      <Specimen label="All of them at 320px">
        <PhoneFrame>
          <QuietList
            values={values}
            quotes={WORST_CASES.flatMap((worstCase) => worstCase.quotes)}
          />
        </PhoneFrame>
      </Specimen>
      <Specimen label="Loading at 320px">
        <PhoneFrame>
          <QuietPlaceholders values={values} label="Loading stocks…" />
        </PhoneFrame>
      </Specimen>
    </ListPage>
  );
}
