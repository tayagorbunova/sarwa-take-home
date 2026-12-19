import { useEffect, useState } from "react";
import {
  type KeyNumbers,
  LAB_CLOCKS,
  mockKeyNumbers,
  mockPriceAt,
} from "@/routes/lab/-mock/mock-history.ts";
import { mockQuote, useMockQuotes } from "@/routes/lab/-mock/mock-market.ts";
import type { MockStock } from "@/routes/lab/-mock/stocks.ts";
import { APPROVED_LOOK, StockTop } from "@/routes/lab/-stock-page/stock-top.tsx";
import { PhoneFrame, Specimen } from "@/routes/lab/-switcher/specimen.tsx";
import type { VolumeFormat } from "./key-number-format.ts";
import styles from "./key-numbers-lab.module.css";
import {
  KeyStatistics,
  type KeyStatisticsLook,
  type KeyStatisticsStatus,
} from "./key-statistics.tsx";

export const MOMENTS = [
  "regular hours",
  "after hours",
  "overnight",
  "pre-market",
  "weekend",
] as const;

export type Moment = (typeof MOMENTS)[number];

type Attempt = "first" | "retry";

type StateProps = {
  look: KeyStatisticsLook;
};

type StockPageProps = StateProps & {
  clock: number;
};

type StockPageStateProps = StateProps & {
  moment: Moment;
};

type StressCase = {
  label: string;
  numbers: KeyNumbers;
  volumeFormat: VolumeFormat;
};

type StressStatisticsProps = StateProps & {
  stressCase: StressCase;
};

const APPLE: MockStock = { symbol: "AAPL", name: "Apple", price: 337.76, previousClose: 328.73 };

const MOMENT_CLOCKS: Record<Moment, number> = {
  "regular hours": LAB_CLOCKS.regular,
  "after hours": LAB_CLOCKS.afterHours,
  overnight: LAB_CLOCKS.overnight,
  "pre-market": LAB_CLOCKS.preMarket,
  weekend: LAB_CLOCKS.weekend,
};

const MOMENT_LABELS: Record<Moment, string> = {
  "regular hours": "Regular hours, Friday 2:05 PM ET: today’s numbers so far",
  "after hours": "After hours, Friday 6:30 PM ET: today’s final numbers",
  overnight: "Overnight, Friday 1:30 AM ET: Thursday’s numbers until 9:30 AM",
  "pre-market": "Pre-market, Friday 7:30 AM ET: Thursday’s numbers until 9:30 AM",
  weekend: "Weekend, Saturday 11:00 AM ET: Friday’s numbers",
};

const LOADING_MS = 2000;

const RETRY_MS = 1500;

const FRIDAY = LAB_CLOCKS.regular;

const WEDNESDAY_CLOSE = Date.UTC(2026, 11, 16, 21);

const STRESS_CASES: readonly StressCase[] = [
  {
    label: "Five-digit prices and over a billion shares, in full",
    numbers: {
      session: { state: "open" },
      open: 12_345.67,
      previousClose: 12_001.23,
      dayRange: { low: 11_987.65, high: 12_456.78 },
      yearRange: { low: 8765.43, high: 13_579.24 },
      volume: 1_234_567_890,
    },
    volumeFormat: "full",
  },
  {
    label: "The opening bell: one price so far, and no shares traded",
    numbers: {
      session: { state: "open" },
      open: 330.69,
      previousClose: 328.73,
      dayRange: { low: 330.69, high: 330.69 },
      yearRange: { low: 254.96, high: 389.58 },
      volume: 0,
    },
    volumeFormat: "short",
  },
  {
    label: "The longest day name in the note",
    numbers: {
      session: { state: "closed", closeTime: WEDNESDAY_CLOSE },
      open: 326.1,
      previousClose: 324.5,
      dayRange: { low: 323.88, high: 329.4 },
      yearRange: { low: 254.96, high: 389.58 },
      volume: 51_234_567,
    },
    volumeFormat: "short",
  },
];

function useLiveQuote(clock: number) {
  const quotes = useMockQuotes();
  const quote = quotes.find((candidate) => candidate.symbol === APPLE.symbol) ?? mockQuote(APPLE);
  const shift = mockPriceAt(APPLE, clock) / APPLE.price;

  return { ...quote, price: Math.round(quote.price * shift * 100) / 100 };
}

function StockPage({ look, clock }: StockPageProps) {
  const quote = useLiveQuote(clock);
  const numbers = mockKeyNumbers(APPLE, clock, quote.price);

  return (
    <div className={styles.stockPage}>
      <StockTop
        look={APPROVED_LOOK}
        stock={APPLE}
        quote={quote}
        clock={clock}
        historyStatus="ready"
      />
      <KeyStatistics status={{ kind: "ready", numbers }} clock={clock} look={look} />
    </div>
  );
}

function MomentStatistics({ look, clock }: StockPageProps) {
  const numbers = mockKeyNumbers(APPLE, clock, mockPriceAt(APPLE, clock));

  return <KeyStatistics status={{ kind: "ready", numbers }} clock={clock} look={look} />;
}

function ArrivingStatistics({ look }: StateProps) {
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoaded(true), LOADING_MS);

    return () => clearTimeout(timer);
  }, []);

  const status: KeyStatisticsStatus = isLoaded
    ? { kind: "ready", numbers: mockKeyNumbers(APPLE, FRIDAY, APPLE.price) }
    : { kind: "loading" };

  return <KeyStatistics status={status} clock={FRIDAY} look={look} />;
}

function RetryingStatistics({ look }: StateProps) {
  const [attempt, setAttempt] = useState<Attempt>("first");
  const [status, setStatus] = useState<KeyStatisticsStatus>({ kind: "loading" });

  useEffect(() => {
    const timer =
      attempt === "first"
        ? setTimeout(() => setStatus({ kind: "failed" }), LOADING_MS)
        : setTimeout(() => {
            setStatus({ kind: "ready", numbers: mockKeyNumbers(APPLE, FRIDAY, APPLE.price) });
          }, RETRY_MS);

    return () => clearTimeout(timer);
  }, [attempt]);

  function handleRetry() {
    setStatus({ kind: "loading" });
    setAttempt("retry");
  }

  return <KeyStatistics status={status} clock={FRIDAY} look={look} onRetry={handleRetry} />;
}

function StressStatistics({ look, stressCase }: StressStatisticsProps) {
  return (
    <KeyStatistics
      status={{ kind: "ready", numbers: stressCase.numbers }}
      clock={FRIDAY}
      look={{ ...look, volumeFormat: stressCase.volumeFormat }}
    />
  );
}

export function StockPageState({ look, moment }: StockPageStateProps) {
  return (
    <main className={styles.page}>
      <StockPage look={look} clock={MOMENT_CLOCKS[moment]} />
    </main>
  );
}

export function EveryMomentState({ look }: StateProps) {
  return (
    <main className={styles.page}>
      {MOMENTS.map((moment) => (
        <Specimen key={moment} label={MOMENT_LABELS[moment]}>
          <MomentStatistics look={look} clock={MOMENT_CLOCKS[moment]} />
        </Specimen>
      ))}
    </main>
  );
}

export function LoadingState({ look }: StateProps) {
  return (
    <main className={styles.page}>
      <Specimen label="Waiting for the numbers">
        <KeyStatistics status={{ kind: "loading" }} clock={FRIDAY} look={look} />
      </Specimen>
      <Specimen label="Arrives after 2 seconds (press R to replay)">
        <ArrivingStatistics look={look} />
      </Specimen>
      <Specimen label="Waiting at 320px">
        <PhoneFrame>
          <KeyStatistics status={{ kind: "loading" }} clock={FRIDAY} look={look} />
        </PhoneFrame>
      </Specimen>
    </main>
  );
}

export function FailedState({ look }: StateProps) {
  return (
    <main className={styles.page}>
      <Specimen label="Fails after 2 seconds, then Try again loads them (press R to replay)">
        <RetryingStatistics look={look} />
      </Specimen>
      <Specimen label="Couldn’t load, at 320px">
        <PhoneFrame>
          <KeyStatistics status={{ kind: "failed" }} clock={FRIDAY} look={look} />
        </PhoneFrame>
      </Specimen>
    </main>
  );
}

export function StressState({ look }: StateProps) {
  return (
    <main className={styles.page}>
      {STRESS_CASES.map((stressCase) => (
        <Specimen key={stressCase.label} label={stressCase.label}>
          <StressStatistics look={look} stressCase={stressCase} />
        </Specimen>
      ))}
      <Specimen label="All of them at 320px">
        <PhoneFrame>
          <div className={styles.stack}>
            {STRESS_CASES.map((stressCase) => (
              <StressStatistics key={stressCase.label} look={look} stressCase={stressCase} />
            ))}
          </div>
        </PhoneFrame>
      </Specimen>
      <Specimen label="On the stock page at 320px, before the open">
        <PhoneFrame>
          <StockPage look={look} clock={MOMENT_CLOCKS["pre-market"]} />
        </PhoneFrame>
      </Specimen>
    </main>
  );
}
