import type { Quote } from "@sarwa-take-home/contracts";
import { type ComponentProps, useState } from "react";
import { PriceReadout } from "@/features/stock-chart";
import { Button } from "@/ui/button/button.tsx";
import { GalleryExample, GalleryExamples, GallerySection } from "./gallery-section.tsx";
import styles from "./price-readout-section.module.css";

type ReadoutProps = ComponentProps<typeof PriceReadout>;

type Example = Pick<ReadoutProps, "quote" | "period" | "baseline" | "pointed" | "now"> & {
  caption: string;
  isFrozen?: boolean;
  width: "page" | "phone";
};

const FRIDAY_AFTERNOON = Date.UTC(2026, 11, 18, 19, 5);

const FRIDAY_EVENING = Date.UTC(2026, 11, 18, 22, 0);

const SATURDAY = Date.UTC(2026, 11, 19, 15, 0);

const MONDAY_PRE_MARKET = Date.UTC(2026, 11, 21, 12, 0);

const APPLE_OPEN: Quote = {
  symbol: "AAPL",
  price: "337.76",
  time: FRIDAY_AFTERNOON,
  session: "regular",
  regularSession: {
    date: "2026-12-18",
    open: "331.72",
    high: "338.80",
    low: "326.33",
    close: null,
    previousClose: "328.73",
    volume: 30_810_000,
  },
};

const APPLE_AFTER_HOURS: Quote = {
  ...APPLE_OPEN,
  price: "338.36",
  time: FRIDAY_EVENING,
  session: "after-hours",
  regularSession: { ...APPLE_OPEN.regularSession, close: "337.76" },
};

const APPLE_PRE_MARKET: Quote = {
  ...APPLE_AFTER_HOURS,
  price: "335.00",
  time: MONDAY_PRE_MARKET,
  session: "pre-market",
};

const BERKSHIRE: Quote = {
  symbol: "BRK.A",
  price: "698765.43",
  time: FRIDAY_EVENING,
  session: "after-hours",
  regularSession: {
    date: "2026-12-18",
    open: "708120.15",
    high: "712345.67",
    low: "707900.00",
    close: "712000.00",
    previousClose: "608120.15",
    volume: 1_234,
  },
};

const QUIET: Quote = {
  ...APPLE_OPEN,
  price: "174.98",
  regularSession: { ...APPLE_OPEN.regularSession, previousClose: "174.98" },
};

const SINCE_CLOSE = { kind: "ready", price: "328.73" } as const;

const EXAMPLES: readonly Example[] = [
  {
    caption: "Loading: a bar stands in for the price and for the change",
    quote: undefined,
    period: "1D",
    baseline: { kind: "loading" },
    pointed: undefined,
    now: FRIDAY_AFTERNOON,
    width: "page",
  },
  {
    caption: "1D after hours: the day’s change, then the move since the close",
    quote: APPLE_AFTER_HOURS,
    period: "1D",
    baseline: SINCE_CLOSE,
    pointed: undefined,
    now: FRIDAY_EVENING,
    width: "page",
  },
  {
    caption: "1D on a weekend: the first line names the day of the last close",
    quote: APPLE_AFTER_HOURS,
    period: "1D",
    baseline: SINCE_CLOSE,
    pointed: undefined,
    now: SATURDAY,
    width: "page",
  },
  {
    caption: "1D in pre-market, pointing at a pre-market point: its price and session",
    quote: APPLE_PRE_MARKET,
    period: "1D",
    baseline: { kind: "ready", price: "337.76" },
    pointed: { price: "336.50", from: "337.76", session: "pre-market" },
    now: MONDAY_PRE_MARKET,
    width: "page",
  },
  {
    caption: "1Y: one line for the whole period",
    quote: APPLE_AFTER_HOURS,
    period: "1Y",
    baseline: { kind: "ready", price: "250.00" },
    pointed: undefined,
    now: SATURDAY,
    width: "page",
  },
  {
    caption: "1M while its history loads: a bar stands in for the change",
    quote: APPLE_AFTER_HOURS,
    period: "1M",
    baseline: { kind: "loading" },
    pointed: undefined,
    now: SATURDAY,
    width: "page",
  },
  {
    caption: "1M whose history couldn’t load: no change, and its space stays",
    quote: APPLE_AFTER_HOURS,
    period: "1M",
    baseline: { kind: "unavailable" },
    pointed: undefined,
    now: SATURDAY,
    width: "page",
  },
  {
    caption: "Frozen while the connection is down: the price and changes turn grey",
    quote: APPLE_AFTER_HOURS,
    period: "1D",
    baseline: SINCE_CLOSE,
    pointed: undefined,
    now: FRIDAY_EVENING,
    isFrozen: true,
    width: "page",
  },
  {
    caption: "Stress: a six-figure price and change, at the narrowest phone, after hours",
    quote: BERKSHIRE,
    period: "1D",
    baseline: { kind: "ready", price: "608120.15" },
    pointed: undefined,
    now: FRIDAY_EVENING,
    width: "phone",
  },
  {
    caption: "Stress: a day with no change",
    quote: QUIET,
    period: "1D",
    baseline: { kind: "ready", price: "174.98" },
    pointed: undefined,
    now: FRIDAY_AFTERNOON,
    width: "page",
  },
];

function MovingExample() {
  const [cents, setCents] = useState(33_776);
  const quote = { ...APPLE_OPEN, price: (cents / 100).toFixed(2) };

  return (
    <div className={styles.frame} data-width="page">
      <PriceReadout
        quote={quote}
        period="1D"
        baseline={SINCE_CLOSE}
        pointed={undefined}
        now={FRIDAY_AFTERNOON}
        isFrozen={false}
      />
      <div className={styles.buttons}>
        <Button onClick={() => setCents(cents + 1)}>Up a cent</Button>
        <Button onClick={() => setCents(cents - 1)}>Down a cent</Button>
      </div>
    </div>
  );
}

export function PriceReadoutSection() {
  return (
    <GallerySection
      title="Price readout"
      description="The stock page’s price above the chart, with its change. On 1D outside regular hours, a second, smaller line shows the move since the last close and names the session. Longer periods show one line over the whole period. Pointing at the chart shows that point’s price and change instead. Both lines always keep their space, so the chart never moves. While the connection is down, the price and changes turn grey."
    >
      <GalleryExamples layout="column">
        <GalleryExample caption="1D, market open: press a button to see the price flash, with its caret after the price">
          <MovingExample />
        </GalleryExample>
        {EXAMPLES.map((example) => (
          <GalleryExample key={example.caption} caption={example.caption}>
            <div className={styles.frame} data-width={example.width}>
              <PriceReadout
                quote={example.quote}
                period={example.period}
                baseline={example.baseline}
                pointed={example.pointed}
                now={example.now}
                isFrozen={example.isFrozen ?? false}
              />
            </div>
          </GalleryExample>
        ))}
      </GalleryExamples>
    </GallerySection>
  );
}
