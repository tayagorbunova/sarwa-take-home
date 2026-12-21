import type { Quote } from "@sarwa-take-home/contracts";
import type { ComponentProps } from "react";
import { KeyStatistics } from "@/features/key-statistics";
import { GalleryExample, GalleryExamples, GallerySection } from "./gallery-section.tsx";
import styles from "./key-statistics-section.module.css";

type Status = ComponentProps<typeof KeyStatistics>["status"];

type Example = {
  caption: string;
  status: Status;
  now: number;
  width: "list" | "phone";
};

const FRIDAY_AFTERNOON = Date.UTC(2026, 11, 18, 19, 5);

const FRIDAY_EVENING = Date.UTC(2026, 11, 18, 23, 30);

const FRIDAY_MORNING = Date.UTC(2026, 11, 18, 12, 30);

const APPLE_SESSION: Quote["regularSession"] = {
  date: "2026-12-18",
  open: "331.72",
  high: "338.80",
  low: "326.33",
  close: null,
  previousClose: "328.73",
  volume: 30_810_000,
};

function ready(session: Partial<Quote["regularSession"]>, yearLow = "243.42"): Status {
  return {
    kind: "ready",
    numbers: {
      session: { ...APPLE_SESSION, ...session },
      yearRange: { low: yearLow, high: "360.83" },
    },
  };
}

const BERKSHIRE: Status = {
  kind: "ready",
  numbers: {
    session: {
      date: "2026-12-18",
      open: "708120.15",
      high: "712345.67",
      low: "707900.00",
      close: "712000.00",
      previousClose: "708120.15",
      volume: 1_234_567_890,
    },
    yearRange: { low: "598712.34", high: "812345.67" },
  },
};

const QUIET: Status = {
  kind: "ready",
  numbers: {
    session: {
      date: "2026-12-18",
      open: "174.98",
      high: "174.98",
      low: "174.98",
      close: null,
      previousClose: "174.98",
      volume: 0,
    },
    yearRange: { low: "0.12", high: "174.98" },
  },
};

const EXAMPLES: readonly Example[] = [
  {
    caption: "Loading: the labels show, and a bar stands in for each number",
    status: { kind: "loading" },
    now: FRIDAY_AFTERNOON,
    width: "list",
  },
  {
    caption: "Couldn’t load",
    status: { kind: "failed" },
    now: FRIDAY_AFTERNOON,
    width: "list",
  },
  {
    caption: "Market open: today’s numbers so far, following the price",
    status: ready({}),
    now: FRIDAY_AFTERNOON,
    width: "list",
  },
  {
    caption: "After hours: today’s final numbers",
    status: ready({ close: "337.76" }),
    now: FRIDAY_EVENING,
    width: "list",
  },
  {
    caption: "Before the next open: the last session’s numbers",
    status: ready({ date: "2026-12-17", close: "328.73" }),
    now: FRIDAY_MORNING,
    width: "list",
  },
  {
    caption:
      "Stress: a six-figure price, a volume over a billion, at the narrowest phone, after hours",
    status: BERKSHIRE,
    now: FRIDAY_EVENING,
    width: "phone",
  },
  {
    caption: "Stress: a day with one price and no volume, and a 52-week low under a dollar",
    status: QUIET,
    now: FRIDAY_AFTERNOON,
    width: "list",
  },
  {
    caption: "Couldn’t load, at the narrowest phone",
    status: { kind: "failed" },
    now: FRIDAY_AFTERNOON,
    width: "phone",
  },
];

export function KeyStatisticsSection() {
  return (
    <GallerySection
      title="Key statistics"
      description="The latest regular session’s open, previous close, day’s range and volume, with the 52-week range. While the market is open they follow the live price; otherwise a note says which day’s close they’re from. While they load, the labels show with a bar for each number, and nothing is announced. A failure is announced, and Try again moves focus to the heading."
    >
      <GalleryExamples layout="column">
        {EXAMPLES.map((example) => (
          <GalleryExample key={example.caption} caption={example.caption}>
            <div className={styles.frame} data-width={example.width}>
              <KeyStatistics status={example.status} now={example.now} onRetry={() => {}} />
            </div>
          </GalleryExample>
        ))}
      </GalleryExamples>
    </GallerySection>
  );
}
